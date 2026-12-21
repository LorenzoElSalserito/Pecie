import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { parseFrontmatter, stripFrontmatter } from '@pecie/domain'
import {
  readUserError,
  validateProjectMetadata,
  type AuthorRole,
  type ExportProfile,
  type ProjectMetadata
} from '@pecie/schemas'

import { closestLocale } from '../export/page-layout/page-layout-text'
import { ProjectFileSystem } from '../fs/project-file-system'
import { EXPORT_PROFILES_DIRECTORY } from '../project/default-export-profiles'
import type { ExportService } from '../project/export-service'
import { ProjectService } from '../project/project-service'
import { TemplatePackService } from './template-pack-service'

export interface PreviewPackPdfInput {
  /** The `.pe-template` file. */
  packPath: string
  /** Markdown with the text to lay out; its frontmatter gives the project fields. */
  sourcePath: string
  outputPath: string
  /** Export profile of the pack to use. The first PDF one when missing. */
  profileId?: string
}

/**
 * Exports a sample text with a pack that is not installed, the way a real project would be exported. Everything
 * happens in a temporary folder: no project, setting or installed pack is touched. Throws with the reason on failure.
 */
export async function previewPackPdf(
  input: PreviewPackPdfInput,
  exportService: ExportService,
  appVersion: string
): Promise<void> {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-pack-preview-'))
  try {
    const packs = new TemplatePackService(path.join(folder, 'app-data'), appVersion)
    const installed = await packs.installPack(input.packPath)
    if (!installed.pack) throw new Error(`The pack was refused: ${describeIssues(installed.issues)}`)

    const fileSystem = new ProjectFileSystem()
    const projectPath = await createSampleProject(fileSystem, folder, input.sourcePath)
    const { added, issues } = await packs.addToProject(installed.pack.id, projectPath, fileSystem)
    if (issues.length > 0) throw new Error(`The pack was refused: ${describeIssues(issues)}`)
    if (added.length === 0) throw new Error('The pack has no export profiles.')

    const profile = await findPdfProfile(fileSystem, projectPath, installed.pack.id, input.profileId)
    await writeSampleBinder(fileSystem, projectPath, profile.include.binderRoot)
    const exported = await exportService.exportDocument({
      projectPath,
      profileId: profile.id,
      format: profile.format,
      scope: 'whole-project',
      outputPath: fileSystem.resolveProjectPath(projectPath, 'exports/out/preview.pdf')
    })
    if (!exported.success || !exported.outputPath) throw new Error(exported.log.map(readableError).join('\n'))
    await copyFile(exported.outputPath, input.outputPath)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

const SAMPLE_DOCUMENT = 'docs/sample.md'

/** The interface translates coded errors; on the command line their code and values say enough. */
const readableError = (message: string): string => {
  const coded = readUserError(message)
  return coded ? [coded.code, ...Object.values(coded.params), message.split('›').at(-1)?.trim()].filter(Boolean).join(' ') : message
}

const describeIssues = (issues: { code: string; path: string; detail?: string }[]): string =>
  issues.map(({ code, path: where, detail }) => [code, where, detail].filter(Boolean).join(' ')).join('; ')

async function findPdfProfile(
  fileSystem: ProjectFileSystem,
  projectPath: string,
  packId: string,
  profileId: string | undefined
): Promise<ExportProfile> {
  const { profileFiles } = await fileSystem.readJson<{ profileFiles: string[] }>(
    projectPath,
    `exports/packs/${packId}/pack-record.json`
  )
  for (const file of profileFiles) {
    const profile = await fileSystem.readJson<ExportProfile>(projectPath, `${EXPORT_PROFILES_DIRECTORY}/${file}`)
    if (profile.format === 'pdf' && (profileId === undefined || profile.id === profileId)) return profile
  }
  throw new Error(profileId ? `The pack has no PDF profile "${profileId}".` : 'The pack has no PDF profile.')
}

/** A project with one document. The fields are the ones packs can print, with the names their bindings use. */
async function createSampleProject(
  fileSystem: ProjectFileSystem,
  folder: string,
  sourcePath: string
): Promise<string> {
  const source = await readFile(sourcePath, 'utf8')
  const frontmatter = parseFrontmatter(source)
  const text = (key: string): string => {
    const value = frontmatter[key]
    return typeof value === 'string' ? value.trim() : ''
  }
  const language = closestLocale(text('project.language'))
  const title = text('project.title') || 'Sample'

  const { projectPath, project } = await new ProjectService(fileSystem).createProject({
    directory: folder,
    projectName: 'sample',
    title,
    language,
    template: 'blank',
    authorProfile: {
      name: text('author.name') || 'Author',
      role: (text('author.role') || 'author') as AuthorRole,
      institutionName: text('author.institution') || undefined,
      department: text('author.department') || undefined,
      preferredLanguage: language
    }
  })
  await fileSystem.writeJson(
    projectPath,
    'project.json',
    validateProjectMetadata({
      ...project,
      subtitle: text('project.subtitle') || undefined,
      documentKind: (text('project.documentKind') || 'blank') as ProjectMetadata['documentKind']
    })
  )
  await fileSystem.writeText(
    projectPath,
    SAMPLE_DOCUMENT,
    `---\ntitle: ${text('document.title') || title}\n---\n\n${stripFrontmatter(source)}`
  )
  const bibliography = text('bibliography')
  if (bibliography)
    await copyFile(
      path.resolve(path.dirname(sourcePath), bibliography),
      fileSystem.resolveProjectPath(projectPath, 'citations/references.bib')
    )
  return projectPath
}

/** The sample sits in the part of the binder the profile exports, whatever its name is. */
async function writeSampleBinder(
  fileSystem: ProjectFileSystem,
  projectPath: string,
  rootId = 'root'
): Promise<void> {
  await fileSystem.writeJson(projectPath, 'binder.json', {
    schemaVersion: '1.0.0',
    rootId,
    nodes: [
      { id: rootId, type: 'folder', title: 'Sample', children: ['sample-document'] },
      { id: 'sample-document', type: 'document', title: 'Sample', path: SAMPLE_DOCUMENT }
    ]
  })
}
