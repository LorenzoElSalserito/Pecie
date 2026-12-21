import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import {
  PACK_ARCHIVE_LIMITS,
  PACK_MANIFEST_PATH,
  inspectPackArchive,
  isPackCompatible,
  validatePackManifest,
  type TemplatePackManifest
} from '@pecie/pack-contract'
import type { ProjectTemplateDefinition } from '@pecie/domain'
import { UserFacingError, validateExportProfile, type ExportProfile } from '@pecie/schemas'
import type {
  AddTemplatePackToProjectResponse,
  CreateProjectRequest,
  InstallTemplatePackResponse,
  ListProjectTextStylesResponse,
  ListTemplatePacksResponse,
  TemplatePackIssue,
  TemplatePackSummary
} from '@pecie/schemas'

import { ProjectFileSystem } from '../fs/project-file-system'
import { EXPORT_PROFILES_DIRECTORY } from '../project/default-export-profiles'
import { pageLayoutFiles } from '../export/page-layout/prepare-page-layout'
import { PROJECT_PACKS_DIRECTORY, readProjectTextStyles, textStyleFiles } from '../export/text-styles/project-text-styles'
import { toExportProfileFilename } from '../project/export-arg-builder'
import {
  chooseStarter,
  projectTemplateFromStarter,
  readPackStructures,
  summarizeStructures
} from './project-structure'
import { isPackAllowed } from '../policy/organization-policy'
import { PublisherKeyStore } from './publisher-key-store'

type InstallRecord = { current: { installedAt: string }; previous?: { installedAt: string } }

/** A pack id is one folder name: reverse-domain words, never a path. */
const PACK_ID = /^[a-z][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*)+$/

/** Pack files an export profile may point to as its template or theme. */
const PROFILE_FILE_KINDS = new Set(['latex-template', 'html-template', 'theme'])

/** What a project remembers about a pack it took export profiles from, so adding again updates them. */
type ProjectPackRecord = { version: string; profileFiles: string[] }

/**
 * Installs template packs into the app data folder, one folder per pack id:
 * `current/` holds the pack in use and `previous/` the version it replaced, so an update can be undone.
 */
export class TemplatePackService {
  private readonly root: string

  public constructor(
    appDataDirectory: string,
    private readonly appVersion: string,
    private readonly publisherKeys = new PublisherKeyStore(appDataDirectory)
  ) {
    this.root = join(appDataDirectory, 'template-packs')
  }

  public async listPacks(): Promise<ListTemplatePacksResponse> {
    let entries: string[]
    try {
      entries = (await readdir(this.root, { withFileTypes: true }))
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    } catch {
      return { packs: [] }
    }
    const packs: TemplatePackSummary[] = []
    for (const id of entries.filter((entry) => PACK_ID.test(entry)).sort()) {
      const summary = await this.readSummary(id)
      if (summary) packs.push(summary)
    }
    return { packs }
  }

  public async installPack(path: string): Promise<InstallTemplatePackResponse> {
    const result = async (
      status: InstallTemplatePackResponse['status'],
      issues: TemplatePackIssue[] = [],
      pack?: TemplatePackSummary
    ): Promise<InstallTemplatePackResponse> => ({
      status,
      issues,
      ...(pack ? { pack } : {}),
      ...(await this.listPacks())
    })

    let size: number
    try {
      size = (await stat(path)).size
    } catch {
      return result('rejected', [{ code: 'missing-file', path }])
    }
    if (size > PACK_ARCHIVE_LIMITS.maxArchiveBytes)
      return result('rejected', [{ code: 'archive-too-large', path: '' }])

    const inspection = await inspectPackArchive(
      new Uint8Array(await readFile(path)),
      this.appVersion
    )
    if (!inspection.ok) return result('rejected', inspection.issues)
    const { manifest, files } = inspection
    if (!inspection.compatible) {
      return result('incompatible', [
        { code: 'incompatible', path: '/compatibility/pecie', detail: manifest.compatibility.pecie }
      ])
    }

    const packDirectory = join(this.root, manifest.id)
    const installed = await this.readManifest(manifest.id, 'current')
    const signature = await this.publisherKeys.verify(manifest)
    if (signature.status === 'invalid')
      return result('rejected', [{ code: 'invalid-signature', path: '/signature', detail: signature.key?.name }])
    if (!(await this.isAllowed(signature.status))) return result('rejected', [{ code: 'policy-unverified', path: '/signature' }])
    if (installed) {
      // A pack known to come from a publisher is only updated by that publisher.
      const { status, key } = await this.publisherKeys.verify(installed)
      if (status === 'verified' && signature.key?.keyId !== key?.keyId)
        return result('rejected', [{ code: 'publisher-changed', path: '/signature', detail: key?.name }])
    }
    if (installed?.version === manifest.version)
      return result('unchanged', [], (await this.readSummary(manifest.id))!)

    // Write the new version beside the old one first, so a failure never leaves the pack half installed.
    const staging = join(packDirectory, `.staging-${randomUUID()}`)
    try {
      for (const [filePath, bytes] of files) {
        const target = join(staging, filePath)
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, bytes)
      }
      const now = new Date().toISOString()
      const record: InstallRecord = { current: { installedAt: now } }
      if (installed) {
        const previousRecord = await this.readRecord(manifest.id)
        await rm(join(packDirectory, 'previous'), { recursive: true, force: true })
        await rename(join(packDirectory, 'current'), join(packDirectory, 'previous'))
        record.previous = previousRecord?.current ?? { installedAt: now }
      }
      await rename(staging, join(packDirectory, 'current'))
      await this.writeRecord(manifest.id, record)
    } finally {
      await rm(staging, { recursive: true, force: true })
    }
    return result(installed ? 'updated' : 'installed', [], (await this.readSummary(manifest.id))!)
  }

  public async removePack(id: string): Promise<ListTemplatePacksResponse> {
    if (PACK_ID.test(id)) await rm(join(this.root, id), { recursive: true, force: true })
    return this.listPacks()
  }

  /** Swaps the pack in use with the version it replaced, so restoring can itself be undone. */
  public async restorePreviousPack(id: string): Promise<ListTemplatePacksResponse> {
    if (!PACK_ID.test(id) || !(await this.readManifest(id, 'previous'))) return this.listPacks()
    const packDirectory = join(this.root, id)
    const swap = join(packDirectory, `.swap-${randomUUID()}`)
    await rename(join(packDirectory, 'current'), swap)
    await rename(join(packDirectory, 'previous'), join(packDirectory, 'current'))
    await rename(swap, join(packDirectory, 'previous'))
    const record = await this.readRecord(id)
    if (record?.previous)
      await this.writeRecord(id, { current: record.previous, previous: record.current })
    return this.listPacks()
  }

  /**
   * Copies the pack's export profiles into a project, with the templates and themes they use, so the project
   * exports with them even where the pack is not installed. The manifest goes along when the project needs its page
   * masters or its text styles. Adding the same pack again replaces what it added.
   */
  public async addToProject(
    id: string,
    projectPath: string,
    fileSystem = new ProjectFileSystem()
  ): Promise<AddTemplatePackToProjectResponse> {
    const rejected = (issues: TemplatePackIssue[]): AddTemplatePackToProjectResponse => ({
      status: 'rejected',
      added: [],
      addedStyles: [],
      issues
    })
    const manifest = PACK_ID.test(id) ? await this.readManifest(id, 'current') : undefined
    if (!manifest) return rejected([{ code: 'missing-manifest', path: id }])
    const signature = (await this.publisherKeys.verify(manifest)).status
    if (signature === 'invalid') return rejected([{ code: 'invalid-signature', path: '/signature' }])
    if (!(await this.isAllowed(signature))) return rejected([{ code: 'policy-unverified', path: '/signature' }])
    const profileAssets = manifest.assets.filter((asset) => asset.kind === 'export-profile')
    const textStyles = manifest.textStyles ?? []
    if (profileAssets.length === 0 && textStyles.length === 0)
      return { status: 'nothing-to-add', added: [], addedStyles: [], issues: [] }

    const packFiles = new Map(manifest.assets.map((asset) => [asset.path, asset.kind]))
    const recordPath = `${PROJECT_PACKS_DIRECTORY}/${id}/pack-record.json`
    const owned = new Set(
      (await fileSystem.readJson<ProjectPackRecord>(projectPath, recordPath).catch(() => undefined))
        ?.profileFiles ?? []
    )
    const issues: TemplatePackIssue[] = []
    const profiles: { profile: ExportProfile; file: string; copies: string[] }[] = []
    for (const asset of profileAssets) {
      let profile: ExportProfile
      try {
        profile = validateExportProfile(
          JSON.parse(await readFile(join(this.root, id, 'current', asset.path), 'utf8'))
        )
      } catch {
        issues.push({ code: 'invalid-export-profile', path: asset.path })
        continue
      }
      const copies: string[] = []
      for (const field of ['template', 'theme'] as const) {
        const reference = profile[field]
        if (reference === undefined) continue
        if (!PROFILE_FILE_KINDS.has(packFiles.get(reference) ?? '')) {
          issues.push({ code: 'unknown-reference', path: asset.path, detail: reference })
          continue
        }
        copies.push(reference)
        profile = { ...profile, [field]: `${PROJECT_PACKS_DIRECTORY}/${id}/${reference}` }
      }
      if (profile.pageLayout !== undefined) {
        if (profile.pageLayout === PACK_MANIFEST_PATH && manifest.pageMasters?.length) {
          copies.push(PACK_MANIFEST_PATH, ...pageLayoutFiles(manifest))
          profile = { ...profile, pageLayout: `${PROJECT_PACKS_DIRECTORY}/${id}/${PACK_MANIFEST_PATH}` }
        } else {
          issues.push({
            code: 'unknown-reference',
            path: asset.path,
            detail: profile.pageLayout
          })
        }
      }
      const file = toExportProfileFilename(profile.id)
      const exists = await fileSystem
        .statEntry(projectPath, `${EXPORT_PROFILES_DIRECTORY}/${file}`)
        .then(
          () => true,
          () => false
        )
      if (exists && !owned.has(file))
        issues.push({ code: 'profile-exists', path: asset.path, detail: profile.label })
      profiles.push({ profile, file, copies })
    }
    if (issues.length > 0) return rejected(issues)

    const files = new Set(profiles.flatMap(({ copies }) => copies))
    if (textStyles.length > 0) [PACK_MANIFEST_PATH, ...textStyleFiles(manifest)].forEach((file) => files.add(file))
    for (const reference of files) {
      await fileSystem.copyIntoProject(
        projectPath,
        join(this.root, id, 'current', reference),
        `${PROJECT_PACKS_DIRECTORY}/${id}/${reference}`
      )
    }
    // A manifest left by an older version of the pack would keep offering its styles.
    if (!files.has(PACK_MANIFEST_PATH))
      await fileSystem.deleteEntry(projectPath, `${PROJECT_PACKS_DIRECTORY}/${id}/${PACK_MANIFEST_PATH}`).catch(() => undefined)
    for (const { profile, file } of profiles)
      await fileSystem.writeJson(projectPath, `${EXPORT_PROFILES_DIRECTORY}/${file}`, profile)
    const record: ProjectPackRecord = {
      version: manifest.version,
      profileFiles: profiles.map(({ file }) => file)
    }
    await fileSystem.writeJson(projectPath, recordPath, record)
    return {
      status: 'added',
      added: profiles.map(({ profile }) => profile.label),
      addedStyles: textStyles.map((style) => style.name),
      issues: []
    }
  }

  /**
   * What a new project made from a pack's structure starts with. `addFiles` puts the pack's export profiles and text
   * styles into the project.
   */
  public async projectStructure(
    { packId, structureId }: NonNullable<CreateProjectRequest['packStructure']>,
    language: string
  ): Promise<{ template: ProjectTemplateDefinition; addFiles: (projectPath: string) => Promise<void> }> {
    const unavailable = (detail: string): UserFacingError =>
      new UserFacingError('project-structure-unavailable', {}, `${packId}: ${detail}`)
    const manifest = PACK_ID.test(packId) ? await this.readManifest(packId, 'current') : undefined
    if (!manifest || !isPackCompatible(manifest, this.appVersion)) throw unavailable('no usable pack')
    const signature = (await this.publisherKeys.verify(manifest)).status
    if (signature === 'invalid') throw unavailable('invalid signature')
    if (!(await this.isAllowed(signature))) throw unavailable('not allowed by the organisation')
    const starter = chooseStarter(
      await readPackStructures(join(this.root, packId, 'current'), manifest),
      structureId,
      language
    )
    if (!starter) throw unavailable(`no structure ${structureId}`)
    return {
      template: projectTemplateFromStarter(starter, language),
      addFiles: async (projectPath) => {
        const { status, issues } = await this.addToProject(packId, projectPath)
        if (status === 'rejected') throw unavailable(issues.map(({ code, path }) => `${code} ${path}`).join(', '))
      }
    }
  }

  /** The text styles of every pack added to a project, for the editor. */
  public async listProjectTextStyles(
    projectPath: string,
    fileSystem = new ProjectFileSystem()
  ): Promise<ListProjectTextStylesResponse> {
    return { styles: (await readProjectTextStyles(fileSystem, projectPath)).styles }
  }

  /** What the organisation's rules say about a pack with this signature. */
  private async isAllowed(signature: TemplatePackSummary['signature']): Promise<boolean> {
    return isPackAllowed((await this.publisherKeys.policy.read()).templatePacks, signature)
  }

  private async readManifest(
    id: string,
    slot: 'current' | 'previous'
  ): Promise<TemplatePackManifest | undefined> {
    try {
      const parsed: unknown = JSON.parse(
        await readFile(join(this.root, id, slot, PACK_MANIFEST_PATH), 'utf8')
      )
      return validatePackManifest(parsed).length === 0
        ? (parsed as TemplatePackManifest)
        : undefined
    } catch {
      return undefined
    }
  }

  private async readRecord(id: string): Promise<InstallRecord | undefined> {
    try {
      return JSON.parse(
        await readFile(join(this.root, id, 'install.json'), 'utf8')
      ) as InstallRecord
    } catch {
      return undefined
    }
  }

  private async writeRecord(id: string, record: InstallRecord): Promise<void> {
    await writeFile(
      join(this.root, id, 'install.json'),
      `${JSON.stringify(record, null, 2)}\n`,
      'utf8'
    )
  }

  private async readSummary(id: string): Promise<TemplatePackSummary | undefined> {
    const manifest = await this.readManifest(id, 'current')
    if (!manifest || manifest.id !== id) return undefined
    const previous = await this.readManifest(id, 'previous')
    const record = await this.readRecord(id)
    const signature = await this.publisherKeys.verify(manifest)
    return {
      id,
      version: manifest.version,
      title: manifest.title,
      description: manifest.description ?? '',
      // The name in the manifest is only what the pack says; a verified pack shows the name of the trusted key.
      publisher:
        signature.status === 'verified' && signature.key
          ? signature.key.name
          : manifest.publisher.name,
      signature: signature.status,
      license: manifest.license,
      compatible: isPackCompatible(manifest, this.appVersion),
      ...(previous ? { previousVersion: previous.version } : {}),
      installedAt: record?.current.installedAt ?? '',
      exportProfileCount: manifest.assets.filter((asset) => asset.kind === 'export-profile').length,
      textStyleCount: manifest.textStyles?.length ?? 0,
      documentKinds: manifest.documentKinds ?? [],
      ...((await this.isAllowed(signature.status)) ? {} : { blockedByPolicy: true }),
      structures: summarizeStructures(await readPackStructures(join(this.root, id, 'current'), manifest))
    }
  }
}
