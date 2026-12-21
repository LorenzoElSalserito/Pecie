import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'

import { parseFrontmatter, stripFrontmatter } from '@pecie/domain'
import {
  validateBinderDocument,
  validateManifest,
  validateProjectMetadata,
  type InspectProjectHealthResponse,
  type ProjectHealthProblem,
  type RecoverProjectRequest,
  type RecoverProjectResponse
} from '@pecie/schemas'

import type { ProjectService } from './project-service'

/** Folders whose text files hold the writing; everything else in a project can be rebuilt. */
const CONTENT_FOLDERS = ['docs', 'research']
const TEXT_EXTENSIONS = new Set(['.md', '.markdown', '.txt'])
const MAX_RECOVERED_FILE_BYTES = 5 * 1024 * 1024

const PROJECT_FILES: Array<{ file: string; validate: (value: unknown) => unknown; missing: ProjectHealthProblem; invalid: ProjectHealthProblem }> = [
  { file: 'manifest.json', validate: validateManifest, missing: 'manifest-missing', invalid: 'manifest-invalid' },
  { file: 'project.json', validate: validateProjectMetadata, missing: 'project-missing', invalid: 'project-invalid' },
  { file: 'binder.json', validate: validateBinderDocument, missing: 'binder-missing', invalid: 'binder-invalid' }
]

async function isDirectory(target: string): Promise<boolean> {
  return stat(target)
    .then((entry) => entry.isDirectory())
    .catch(() => false)
}

/** Text files under docs/ and research/, as paths relative to the project, in a stable order. */
async function findContentFiles(projectPath: string): Promise<string[]> {
  const found: string[] = []
  const walk = async (relativeDirectory: string): Promise<void> => {
    const entries = await readdir(path.join(projectPath, relativeDirectory), { withFileTypes: true }).catch(() => [])
    for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
      if (entry.name.startsWith('.')) continue
      const relative = path.posix.join(relativeDirectory, entry.name)
      if (entry.isDirectory()) await walk(relative)
      else if (entry.isFile() && TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) found.push(relative)
    }
  }
  for (const folder of CONTENT_FOLDERS) await walk(folder)
  return found
}

function titleFor(relativePath: string, raw: string): string {
  const frontmatterTitle = parseFrontmatter(raw).title
  if (typeof frontmatterTitle === 'string' && frontmatterTitle.trim()) return frontmatterTitle.trim()
  const heading = /^#{1,6}[ \t]+(.+)$/m.exec(stripFrontmatter(raw))
  if (heading) return heading[1].trim()
  return path.basename(relativePath, path.extname(relativePath))
}

async function readProjectTitle(projectPath: string): Promise<string | null> {
  try {
    const manifest = JSON.parse(await readFile(path.join(projectPath, 'manifest.json'), 'utf8')) as { title?: unknown }
    return typeof manifest.title === 'string' && manifest.title.trim() ? manifest.title.trim() : null
  } catch {
    return null
  }
}

async function availableProjectName(directory: string, base: string): Promise<string> {
  for (let attempt = 1; ; attempt += 1) {
    const name = attempt === 1 ? base : `${base}-${attempt}`
    const taken = await stat(path.join(directory, `${name}.pe`))
      .then(() => true)
      .catch(() => false)
    if (!taken) return name
  }
}

export async function inspectProjectHealth(projectPath: string): Promise<InspectProjectHealthResponse> {
  if (!projectPath.endsWith('.pe') || !(await isDirectory(projectPath))) {
    return { status: 'missing', problems: [], recoverableFiles: 0 }
  }
  const problems: ProjectHealthProblem[] = []
  for (const entry of PROJECT_FILES) {
    let raw: string
    try {
      raw = await readFile(path.join(projectPath, entry.file), 'utf8')
    } catch {
      problems.push(entry.missing)
      continue
    }
    try {
      entry.validate(JSON.parse(raw))
    } catch {
      problems.push(entry.invalid)
    }
  }
  const recoverableFiles = problems.length > 0 ? (await findContentFiles(projectPath)).length : 0
  return { status: problems.length > 0 ? 'damaged' : 'healthy', problems, recoverableFiles }
}

/**
 * Rebuilds a damaged project as a new one next to it: every text file found in docs/ and research/
 * becomes a page of a recovery folder, with a report page first. The damaged folder is only read.
 */
export async function recoverProject(projectService: ProjectService, input: RecoverProjectRequest): Promise<RecoverProjectResponse> {
  const health = await inspectProjectHealth(input.projectPath)
  if (health.status !== 'damaged') {
    throw new Error(`Recovery needs a damaged project folder: ${input.projectPath}`)
  }
  const { labels } = input
  const sourceName = path.basename(input.projectPath, '.pe')
  const directory = path.dirname(input.projectPath)
  const projectName = await availableProjectName(directory, `${sourceName}-recovered`)
  const created = await projectService.createProject({
    directory,
    projectName,
    title: (await readProjectTitle(input.projectPath)) ?? sourceName,
    language: input.language,
    template: 'blank',
    authorProfile: input.authorProfile
  })

  // Only the recovered texts belong in this project: the template's empty pages go.
  const templateNodeIds = created.binder.nodes.find((node) => node.id === created.binder.rootId)?.children ?? []
  for (const nodeId of templateNodeIds) {
    await projectService.deleteBinderNode({ projectPath: created.projectPath, nodeId })
  }

  const folder = await projectService.addBinderNode({
    projectPath: created.projectPath,
    parentId: created.binder.rootId,
    nodeType: 'folder',
    title: labels.folderTitle,
    targetIndex: 0
  })
  const addPage = async (title: string): Promise<string> => {
    const page = await projectService.addBinderNode({
      projectPath: created.projectPath,
      parentId: folder.createdNode.id,
      nodeType: 'document',
      title,
      template: 'blank'
    })
    if (!page.createdNode.documentId) throw new Error(`Recovery page without a document: ${title}`)
    return page.createdNode.documentId
  }
  const writePage = async (documentId: string, title: string, body: string): Promise<void> => {
    await projectService.saveDocument({
      projectPath: created.projectPath,
      documentId,
      title,
      body,
      authorProfile: input.authorProfile,
      saveMode: 'manual'
    })
  }

  // The report comes first in the recovery folder; it is written once the files are in.
  const reportDocumentId = await addPage(labels.reportTitle)

  const recoveredFiles: string[] = []
  const skippedFiles: RecoverProjectResponse['skippedFiles'] = []
  const recoveredPages: Array<{ relativePath: string; title: string }> = []
  for (const relativePath of await findContentFiles(input.projectPath)) {
    const absolutePath = path.join(input.projectPath, relativePath)
    try {
      if ((await stat(absolutePath)).size > MAX_RECOVERED_FILE_BYTES) {
        skippedFiles.push({ path: relativePath, reason: 'too-large' })
        continue
      }
      const raw = await readFile(absolutePath, 'utf8')
      const title = titleFor(relativePath, raw)
      await writePage(await addPage(title), title, stripFrontmatter(raw))
      recoveredPages.push({ relativePath, title })
      recoveredFiles.push(relativePath)
    } catch {
      skippedFiles.push({ path: relativePath, reason: 'unreadable' })
    }
  }

  const list = (items: string[]): string => (items.length > 0 ? items.map((item) => `- ${item}`).join('\n') : `- ${labels.none}`)
  const report = [
    labels.reportIntro,
    `## ${labels.problemsHeading}`,
    list(health.problems.map((problem) => labels.problems[problem])),
    `## ${labels.recoveredHeading}`,
    list(recoveredPages.map((page) => `\`${page.relativePath}\` → ${page.title}`)),
    `## ${labels.skippedHeading}`,
    list(
      skippedFiles.map((file) => `\`${file.path}\`: ${file.reason === 'too-large' ? labels.skippedTooLarge : labels.skippedUnreadable}`)
    )
  ].join('\n\n')
  await writePage(reportDocumentId, labels.reportTitle, `${report}\n`)

  return { projectPath: created.projectPath, recoveredFiles, skippedFiles }
}
