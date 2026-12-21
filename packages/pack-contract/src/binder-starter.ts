import { Collector, LOCAL_ID, isObject, type Json } from './collector'
import { DOCUMENT_KINDS, type DocumentKind, type TemplatePackManifest } from './manifest'
import type { PackIssue } from './validate'

/** The `format` value of a project structure: a JSON file of a pack, listed with the kind `binder-starter`. */
export const BINDER_STARTER_FORMAT = 'pecie-binder-starter'
export const BINDER_STARTER_FORMAT_VERSION = 1

/** The languages a project can have. */
export const BINDER_STARTER_LANGUAGES = [
  'it-IT',
  'en-US',
  'de-DE',
  'es-ES',
  'fr-FR',
  'nl-NL',
  'pl-PL',
  'pt-PT'
] as const
export type BinderStarterLanguage = (typeof BINDER_STARTER_LANGUAGES)[number]

export const BINDER_STARTER_LIMITS = {
  maxFileBytes: 1024 * 1024,
  maxNodes: 200,
  maxDepth: 6
} as const

export interface BinderStarterFolder {
  type: 'folder'
  title: string
  children?: BinderStarterNode[]
}

export interface BinderStarterDocument {
  type: 'document'
  title: string
  /**
   * The first text of the page, in Markdown. `{title}`, `{author}`, `{department}` and `{institution}` become the
   * details of the project, and `{institution|Your university}` gives a text for a missing one. Without a body the
   * page opens with its title.
   */
  body?: string
  /** Whether the page is part of the exported document. True when missing. */
  includeInExport?: boolean
}

export type BinderStarterNode = BinderStarterFolder | BinderStarterDocument

/**
 * What a new project starts with: its folders and first pages. It covers the manuscript only: the reader adds its
 * own places for notes and sources, and gives every page its file and its id.
 */
export interface BinderStarter {
  format: typeof BINDER_STARTER_FORMAT
  formatVersion: typeof BINDER_STARTER_FORMAT_VERSION
  /** Files with the same id are the same structure in different languages. */
  id: string
  language: BinderStarterLanguage
  name: string
  description?: string
  documentKind: DocumentKind
  /** Id of an export profile of the same pack, which the new project uses first. */
  exportProfile?: string
  nodes: BinderStarterNode[]
}

const LINE = {
  name: /^[^\s\p{C}][^\p{C}]{0,59}$/u,
  description: /^[^\p{C}]{0,200}$/u,
  title: /^[^\s\p{C}][^\p{C}]{0,119}$/u
}

/** Checks a parsed structure file. Returns every problem found, or an empty list when the file is valid. */
export function validateBinderStarter(value: unknown): PackIssue[] {
  const check = new Collector()
  if (!isObject(value)) {
    check.add('not-an-object', '')
    return check.issues
  }
  const format = check.string(value, 'format', '')
  if (format !== undefined && format !== BINDER_STARTER_FORMAT) check.add('wrong-format', '/format', format)
  const formatVersion = check.number(value, 'formatVersion', '')
  if (formatVersion !== undefined && formatVersion !== BINDER_STARTER_FORMAT_VERSION)
    check.add('unsupported-format-version', '/formatVersion', String(formatVersion))
  const id = check.string(value, 'id', '')
  if (id !== undefined && !LOCAL_ID.test(id)) check.add('invalid-id', '/id', id)
  check.oneOf(check.string(value, 'language', ''), BINDER_STARTER_LANGUAGES, '/language')
  checkLine(check, value, 'name', '')
  check.matching(value, 'description', '', LINE.description)
  check.oneOf(check.string(value, 'documentKind', ''), DOCUMENT_KINDS, '/documentKind')
  check.string(value, 'exportProfile', '', true)

  const count = { nodes: 0, documents: 0 }
  checkNodes(check, value, 'nodes', '', 1, count)
  if (Array.isArray(value.nodes)) {
    if (count.documents === 0) check.add('missing-field', '/nodes', 'document')
    if (count.nodes > BINDER_STARTER_LIMITS.maxNodes) check.add('unknown-value', '/nodes', String(count.nodes))
  }
  return check.issues
}

function checkLine(check: Collector, object: Json, key: 'name' | 'title', path: string): void {
  if (check.string(object, key, path) !== undefined) check.matching(object, key, path, LINE[key])
}

function checkNodes(
  check: Collector,
  parent: Json,
  key: 'nodes' | 'children',
  path: string,
  depth: number,
  count: { nodes: number; documents: number }
): void {
  const nodes = check.objects(parent, key, path, key === 'children')
  if (nodes.length > 0 && depth > BINDER_STARTER_LIMITS.maxDepth) {
    check.add('unknown-value', `${path}/${key}`, String(depth))
    return
  }
  for (const [node, nodePath] of nodes) {
    count.nodes += 1
    const type = check.string(node, 'type', nodePath)
    check.oneOf(type, ['folder', 'document'], `${nodePath}/type`)
    checkLine(check, node, 'title', nodePath)
    if (type === 'folder') {
      for (const field of ['body', 'includeInExport'])
        if (node[field] !== undefined) check.add('unknown-value', `${nodePath}/${field}`)
      checkNodes(check, node, 'children', nodePath, depth + 1, count)
    } else if (type === 'document') {
      count.documents += 1
      check.string(node, 'body', nodePath, true)
      check.boolean(node, 'includeInExport', nodePath)
      if (node.children !== undefined) check.add('unknown-value', `${nodePath}/children`)
    }
  }
}

/**
 * Checks every structure of a pack: each file on its own, then what they share, that is one file for each id and
 * language, one kind of document for each id, and export profiles the pack really has. The path of a problem is the
 * file's path, followed by `#` and the JSON pointer inside it.
 */
export function validatePackStarters(
  manifest: Pick<TemplatePackManifest, 'assets'>,
  files: ReadonlyMap<string, Uint8Array>
): PackIssue[] {
  const issues: PackIssue[] = []
  const starterAssets = manifest.assets.filter((asset) => asset.kind === 'binder-starter')
  if (starterAssets.length === 0) return issues

  const profileIds = new Set(
    manifest.assets
      .filter((asset) => asset.kind === 'export-profile')
      .map((asset) => parseJson(files.get(asset.path)))
      .map((profile) => (isObject(profile) ? profile.id : undefined))
  )
  const kinds = new Map<string, DocumentKind>()
  const seen = new Set<string>()
  for (const { path } of starterAssets) {
    const bytes = files.get(path)
    if (bytes && bytes.byteLength > BINDER_STARTER_LIMITS.maxFileBytes) {
      issues.push({ code: 'archive-too-large', path })
      continue
    }
    const value = parseJson(bytes)
    if (value === undefined) {
      issues.push({ code: 'invalid-json', path })
      continue
    }
    const fileIssues = validateBinderStarter(value)
    issues.push(...fileIssues.map((issue) => ({ ...issue, path: `${path}#${issue.path}` })))
    if (fileIssues.length > 0) continue
    const starter = value as BinderStarter
    const key = `${starter.id} ${starter.language}`
    if (seen.has(key)) issues.push({ code: 'duplicate-id', path: `${path}#/id`, detail: key })
    seen.add(key)
    const kind = kinds.get(starter.id) ?? starter.documentKind
    kinds.set(starter.id, kind)
    if (kind !== starter.documentKind)
      issues.push({ code: 'unknown-value', path: `${path}#/documentKind`, detail: starter.documentKind })
    if (starter.exportProfile !== undefined && !profileIds.has(starter.exportProfile))
      issues.push({ code: 'unknown-reference', path: `${path}#/exportProfile`, detail: starter.exportProfile })
  }
  return issues
}

function parseJson(bytes: Uint8Array | undefined): unknown {
  if (!bytes) return undefined
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    return undefined
  }
}
