import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import {
  PACK_ARCHIVE_LIMITS,
  PACK_MANIFEST_PATH,
  inspectPluginPackArchive,
  isPackCompatible,
  isValidPluginPackManifest,
  sha256Hex,
  verifyPackFiles,
  type PluginPackManifest
} from '@pecie/pack-contract'
import {
  validatePluginManifest,
  type InspectPluginPackResponse,
  type InstallPluginPackResponse,
  type PluginManifest,
  type PluginPackDetails,
  type TemplatePackIssue
} from '@pecie/schemas'

import { isPackAllowed } from '../policy/organization-policy'
import type { PublisherKeyStore } from '../template-packs/publisher-key-store'

/** A pack id is one folder name: reverse-domain words, never a path. */
const PACK_ID = /^[a-z][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*)+$/
const PLUGIN_MANIFEST_FILENAME = 'plugin.json'

type CheckedPack = {
  manifest: PluginPackManifest
  files: Map<string, Uint8Array>
  archiveHash: string
  publisher: string
  signature: PluginPackDetails['signature']
}

type CheckResult = { ok: true; pack: CheckedPack } | { ok: false; status: 'incompatible' | 'rejected'; issues: TemplatePackIssue[] }

const rejected = (issue: TemplatePackIssue): CheckResult => ({ ok: false, status: 'rejected', issues: [issue] })

const exists = (path: string): Promise<boolean> =>
  stat(path).then(
    () => true,
    () => false
  )

/** The manifest Pecie runs a plugin by, taken from its pack so that the signature covers every field. */
function pluginManifestOf(manifest: PluginPackManifest): PluginManifest {
  return validatePluginManifest({
    id: manifest.id,
    schemaVersion: 1,
    label: manifest.title,
    version: manifest.version,
    ...(manifest.description ? { description: manifest.description } : {}),
    entryPoint: manifest.plugin.entryPoint,
    permissions: manifest.plugin.permissions,
    hooks: manifest.plugin.hooks
  })
}

const manifestText = (manifest: PluginPackManifest): string => `${JSON.stringify(pluginManifestOf(manifest), null, 2)}\n`

/**
 * Installs plugin packs. The plugin in use lives with the others in `plugins/<id>`; the version it replaced is kept
 * in `plugin-packs/<id>/previous`, where Pecie never runs it.
 */
export class PluginPackService {
  private readonly plugins: string
  private readonly store: string

  public constructor(
    appDataDirectory: string,
    private readonly appVersion: string,
    private readonly publisherKeys: PublisherKeyStore
  ) {
    this.plugins = join(appDataDirectory, 'plugins')
    this.store = join(appDataDirectory, 'plugin-packs')
  }

  /** Reads and checks a pack without installing it, so that the person can decide knowing what it does. */
  public async inspect(path: string): Promise<InspectPluginPackResponse> {
    const checked = await this.check(path)
    if (!checked.ok) return { status: checked.status, issues: checked.issues }
    const { manifest, archiveHash, publisher, signature } = checked.pack
    const installed = await this.readManifest(join(this.plugins, manifest.id))
    return {
      status: 'ready',
      issues: [],
      candidate: {
        path,
        archiveHash,
        plugin: pluginManifestOf(manifest),
        publisher,
        signature,
        license: manifest.license,
        ...(installed ? { installedVersion: installed.version } : {})
      }
    }
  }

  /** Installs the pack that `inspect` described: `archiveHash` ties the consent to that exact file. */
  public async install(path: string, archiveHash: string): Promise<InstallPluginPackResponse> {
    const checked = await this.check(path)
    if (!checked.ok) return { status: checked.status, issues: checked.issues }
    const { manifest, files } = checked.pack
    if (checked.pack.archiveHash !== archiveHash)
      return { status: 'rejected', issues: [{ code: 'file-changed', path: '' }] }

    const target = join(this.plugins, manifest.id)
    const details = await this.describe(manifest.id)
    const installed = details && (await this.readManifest(target))
    if (installed?.version === manifest.version && !details?.blocked) return { status: 'unchanged', issues: [] }

    const home = join(this.store, manifest.id)
    const staging = join(home, `.staging-${randomUUID()}`)
    try {
      for (const [filePath, bytes] of files) {
        await mkdir(dirname(join(staging, filePath)), { recursive: true })
        await writeFile(join(staging, filePath), bytes)
      }
      await writeFile(join(staging, PLUGIN_MANIFEST_FILENAME), manifestText(manifest), 'utf8')
      await mkdir(this.plugins, { recursive: true })
      if (details?.blocked === 'changed') {
        // Altered files are no version to go back to.
        await rm(target, { recursive: true, force: true })
        await rename(staging, target)
      } else if (installed) {
        const previous = join(home, 'previous')
        await rm(previous, { recursive: true, force: true })
        await rename(target, previous)
        try {
          await rename(staging, target)
        } catch (error) {
          await rename(previous, target)
          throw error
        }
      } else {
        await rename(staging, target)
      }
    } finally {
      await rm(staging, { recursive: true, force: true })
    }
    return { status: installed && details?.blocked !== 'changed' ? 'updated' : 'installed', issues: [] }
  }

  /** Removes an installed pack and the version kept with it. Plugins added by hand are left alone. */
  public async remove(id: string): Promise<boolean> {
    if (!PACK_ID.test(id) || !(await exists(join(this.plugins, id, PACK_MANIFEST_PATH)))) return false
    await rm(join(this.plugins, id), { recursive: true, force: true })
    await rm(join(this.store, id), { recursive: true, force: true })
    return true
  }

  /** Swaps the plugin in use with the version it replaced, so restoring can itself be undone. */
  public async restorePrevious(id: string): Promise<void> {
    if (!PACK_ID.test(id) || !(await this.describe(id))?.previousVersion) return
    const swap = join(this.store, id, `.swap-${randomUUID()}`)
    await rename(join(this.plugins, id), swap)
    await rename(join(this.store, id, 'previous'), join(this.plugins, id))
    await rename(swap, join(this.store, id, 'previous'))
  }

  /**
   * What Pecie knows about the pack a plugin folder came from; undefined for a plugin added by hand. The files are
   * checked against the pack every time, so a plugin altered after it was accepted is noticed before it runs.
   */
  public async describe(id: string): Promise<PluginPackDetails | undefined> {
    const directory = join(this.plugins, id)
    if (!PACK_ID.test(id) || !(await exists(join(directory, PACK_MANIFEST_PATH)))) return undefined
    const previous = await this.readManifest(join(this.store, id, 'previous'))
    const kept = previous?.id === id ? { previousVersion: previous.version } : {}
    const manifest = await this.readManifest(directory)
    if (!manifest || manifest.id !== id)
      return { publisher: '', signature: 'invalid', license: '', blocked: 'changed', ...kept }

    const read = (path: string): Promise<Uint8Array | undefined> =>
      readFile(join(directory, path)).then(
        (bytes) => new Uint8Array(bytes),
        () => undefined
      )
    const issues = await verifyPackFiles(manifest, { read })
    const pluginManifest = await readFile(join(directory, PLUGIN_MANIFEST_FILENAME), 'utf8').catch(() => '')
    const { status, key } = await this.publisherKeys.verify(manifest)
    const changed = issues.length > 0 || pluginManifest !== manifestText(manifest) || status === 'invalid'
    return {
      publisher: status === 'verified' && key && !changed ? key.name : manifest.publisher.name,
      signature: changed && status === 'verified' ? 'invalid' : status,
      license: manifest.license,
      ...(changed ? { blocked: 'changed' as const } : isPackCompatible(manifest, this.appVersion) ? {} : { blocked: 'incompatible' as const }),
      ...kept
    }
  }

  /** Whether the organisation's rules let a plugin run. One added by hand has no signature to go by. */
  public async isAllowed(signature?: PluginPackDetails['signature']): Promise<boolean> {
    return isPackAllowed((await this.publisherKeys.policy.read()).plugins, signature)
  }

  private async check(path: string): Promise<CheckResult> {
    let size: number
    try {
      size = (await stat(path)).size
    } catch {
      return rejected({ code: 'missing-file', path })
    }
    if (size > PACK_ARCHIVE_LIMITS.maxArchiveBytes) return rejected({ code: 'archive-too-large', path: '' })
    const bytes = new Uint8Array(await readFile(path))
    const inspection = await inspectPluginPackArchive(bytes, this.appVersion)
    if (!inspection.ok) return { ok: false, status: 'rejected', issues: inspection.issues }
    const { manifest, files } = inspection
    if (!inspection.compatible) {
      return {
        ok: false,
        status: 'incompatible',
        issues: [{ code: 'incompatible', path: '/compatibility/pecie', detail: manifest.compatibility.pecie }]
      }
    }
    const { status, key } = await this.publisherKeys.verify(manifest)
    if (status === 'invalid') return rejected({ code: 'invalid-signature', path: '/signature', detail: key?.name })
    if (!(await this.isAllowed(status))) {
      const { plugins } = await this.publisherKeys.policy.read()
      return rejected({ code: plugins === 'none' ? 'policy-plugins' : 'policy-unverified', path: '/signature' })
    }

    const target = join(this.plugins, manifest.id)
    if ((await exists(target)) && !(await exists(join(target, PACK_MANIFEST_PATH))))
      return rejected({ code: 'plugin-exists', path: '/id', detail: manifest.id })
    const installed = await this.readManifest(target)
    if (installed) {
      // A plugin known to come from a publisher is only updated by that publisher.
      const current = await this.publisherKeys.verify(installed)
      if (current.status === 'verified' && current.key?.keyId !== key?.keyId)
        return rejected({ code: 'publisher-changed', path: '/signature', detail: current.key?.name })
    }
    return {
      ok: true,
      pack: {
        manifest,
        files,
        archiveHash: await sha256Hex(bytes),
        publisher: status === 'verified' && key ? key.name : manifest.publisher.name,
        signature: status
      }
    }
  }

  private async readManifest(directory: string): Promise<PluginPackManifest | undefined> {
    try {
      const parsed: unknown = JSON.parse(await readFile(join(directory, PACK_MANIFEST_PATH), 'utf8'))
      return isValidPluginPackManifest(parsed) ? parsed : undefined
    } catch {
      return undefined
    }
  }
}
