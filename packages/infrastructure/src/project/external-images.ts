import { stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  validateBinderDocument,
  type NormalizeExternalImagesRequest,
  type NormalizeExternalImagesResponse
} from '@pecie/schemas'

import { ProjectFileSystem } from '../fs/project-file-system'
import type { ProjectService } from './project-service'

const SUPPORTED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])
/**
 * `![alt](target "title")`, with the target optionally in angle brackets. Older pages often hold
 * bare paths with spaces, so the target may contain them too.
 */
const IMAGE_PATTERN = /!\[([^\]\n]*)\]\(\s*(<[^>\n]+>|[^)\n]+?)((?:\s+"[^"\n]*")?)\s*\)/g

/** The file an image target points to, or null when it is web content or already inside the project. */
function externalFile(target: string, documentPath: string, projectPath: string): string | null {
  const raw = target.startsWith('<') && target.endsWith('>') ? target.slice(1, -1) : target
  if (/^(https?|data|mailto):/i.test(raw)) return null
  let absolute: string
  if (/^file:/i.test(raw)) {
    try {
      absolute = fileURLToPath(raw)
    } catch {
      return null
    }
  } else {
    let decoded = raw
    try {
      decoded = decodeURI(raw)
    } catch {
      // keep the raw target
    }
    absolute = path.isAbsolute(decoded) ? decoded : path.resolve(projectPath, path.dirname(documentPath), decoded)
  }
  const root = `${path.resolve(projectPath)}${path.sep}`
  return absolute.startsWith(root) ? null : absolute
}

async function isFile(target: string): Promise<boolean> {
  return stat(target)
    .then((entry) => entry.isFile())
    .catch(() => false)
}

/**
 * Finds images that pages show from folders outside the project and, unless dry-running, copies
 * them into the project's media (deduplicated by content) and points the links at the copies.
 */
export async function normalizeExternalImages(
  projectService: ProjectService,
  input: NormalizeExternalImagesRequest,
  fileSystem: ProjectFileSystem = new ProjectFileSystem()
): Promise<NormalizeExternalImagesResponse> {
  const binder = validateBinderDocument(await fileSystem.readJson(input.projectPath, 'binder.json'))
  const response: NormalizeExternalImagesResponse = { importable: 0, imported: 0, documentsUpdated: 0, unresolved: [] }

  for (const node of binder.nodes) {
    if (node.type !== 'document' || !node.path) continue
    const documentPath = node.path
    const raw = await fileSystem.readText(input.projectPath, documentPath).catch(() => null)
    if (raw === null) continue

    const replacements = new Map<string, string>()
    const seen = new Set<string>()
    for (const match of raw.matchAll(IMAGE_PATTERN)) {
      const [whole, alt, target, title] = match
      const source = externalFile(target, documentPath, input.projectPath)
      if (!source || seen.has(whole)) continue
      seen.add(whole)
      if (!SUPPORTED_EXTENSIONS.has(path.extname(source).toLowerCase())) {
        response.unresolved.push({ documentTitle: node.title, source, reason: 'unsupported' })
        continue
      }
      if (!(await isFile(source))) {
        response.unresolved.push({ documentTitle: node.title, source, reason: 'missing' })
        continue
      }
      response.importable += 1
      if (input.dryRun) continue
      const imported = await projectService.importImageAsset({ projectPath: input.projectPath, sourcePath: source, altText: alt, documentRelativePath: documentPath })
      const relative = path.posix.relative(path.posix.dirname(documentPath), imported.asset.relativePath)
      replacements.set(whole, `![${alt}](${relative}${title})`)
      response.imported += 1
    }

    if (replacements.size > 0) {
      let next = raw
      for (const [from, to] of replacements) next = next.split(from).join(to)
      await fileSystem.writeText(input.projectPath, documentPath, next)
      response.documentsUpdated += 1
    }
  }
  return response
}
