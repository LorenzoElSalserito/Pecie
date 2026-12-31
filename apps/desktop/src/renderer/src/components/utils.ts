import type * as Monaco from 'monaco-editor'

import { applyFont, applyParagraphStyle, applyWordStyle, closestLanguage, createInitialDocumentBody, defaultExportProfileName, DOCUMENT_STATUSES, formatLabel, projectTemplateText, slugify } from '@pecie/domain'
import type {
  AppSettings,
  BinderNode,
  ProjectHealthProblem,
  SupportedLocale,
  TemplatePackStructure,
  UserErrorCode
} from '@pecie/schemas'
import { readUserError } from '@pecie/schemas'

import { t } from '../i18n'
import type {
  BinderTemplateId,
  ComposerDraft,
  EditorFormatAction,
  TemplateId,
  VisibleBinderNode
} from './types'

export function buildExportFilePath(params: {
  directory: string
  extension: string
  projectTitle: string
  scope: 'current-document' | 'whole-project'
  documentTitle?: string
}): string {
  const baseName =
    params.scope === 'whole-project'
      ? params.projectTitle
      : params.documentTitle?.trim() || params.projectTitle

  return `${params.directory}/${slugify(baseName) || 'export'}.${params.extension}`
}

export function defaultComposer(settings: AppSettings): ComposerDraft {
  return {
    title: '',
    projectName: '',
    template: 'blank',
    language: settings.locale,
    directory: settings.workspaceDirectory
  }
}

export function getGreeting(locale: SupportedLocale, now: Date = new Date()): string {
  const hour = now.getHours()

  if (hour < 12) {
    return t(locale, 'greetingMorning')
  }

  if (hour < 18) {
    return t(locale, 'greetingAfternoon')
  }

  return t(locale, 'greetingEvening')
}

/** «84 words», in lower case except in German, where nouns keep their capital. */
export function wordCountText(locale: SupportedLocale, count: number): string {
  const words = t(locale, 'wordCount')
  return `${count.toLocaleString(locale)} ${locale === 'de-DE' ? words : words.toLowerCase()}`
}

export function stringAccentColor(value: string): string {
  let hash = 0

  for (const char of value) {
    hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0
  }

  const hue = Math.abs(hash) % 360
  return `hsl(${hue} 58% 52%)`
}

/** Says that a template pack was added to the open project, so its text styles may have changed. */
export const PROJECT_PACKS_EVENT = 'pecie:project-packs'
/** Sent when the installed template packs change. */
export const INSTALLED_PACKS_EVENT = 'pecie:installed-packs'

/** Name and description of a pack's project structure, in the reader's language when the pack has it. */
export function structureText(structure: TemplatePackStructure, locale: SupportedLocale): { name: string; description: string } {
  const language = closestLanguage(structure.texts.map((text) => text.language), locale)
  return structure.texts.find((text) => text.language === language) ?? { name: structure.id, description: '' }
}

/** Asks the editor to take the keyboard: sent by the binder when Enter is pressed on an open page. */
export const FOCUS_EDITOR_EVENT = 'pecie:focus-editor'

/** Workflow states a page moves through; other values written by hand are kept and shown as they are. */
const STATUS_KEYS: Record<(typeof DOCUMENT_STATUSES)[number], string> = {
  draft: 'documentStatusDraft',
  'in-progress': 'documentStatusInProgress',
  'needs-review': 'documentStatusNeedsReview',
  final: 'documentStatusFinal'
}

export function documentStatusLabel(locale: SupportedLocale, status: string): string {
  const key = STATUS_KEYS[status as keyof typeof STATUS_KEYS]
  return key ? t(locale, key) : status
}

/** Titles a Markdown body links to with `[[Title]]` or `[[Title|shown text]]`, lower-cased. */
export function wikiLinkTargets(markdown: string): Set<string> {
  const targets = new Set<string>()
  for (const match of markdown.matchAll(/\[\[([^\]|\n]+)(?:\|[^\]\n]*)?\]\]/g)) {
    targets.add(match[1].trim().toLocaleLowerCase())
  }
  return targets
}

export type Backlinks = {
  /** Pages whose text links here with `[[Title]]`. */
  pages: Array<{ nodeId: string; title: string }>
  /** Research notes linked to this page from the Research view. */
  notes: Array<{ noteId: string; title: string; relation: string }>
}

/** Everything that points at one page: text links from other pages and research notes. */
export function computeBacklinks(
  target: { documentId: string; title: string },
  pages: Array<{ nodeId: string; documentId: string; title: string; body: string }>,
  links: Array<{ sourceType: string; sourceId: string; targetType: string; targetId: string; relation: string }>,
  notes: Array<{ id: string; title: string }>
): Backlinks {
  const title = target.title.trim().toLocaleLowerCase()
  const noteTitles = new Map(notes.map((note) => [note.id, note.title]))
  return {
    pages: title
      ? pages
          .filter((page) => page.documentId !== target.documentId && wikiLinkTargets(page.body).has(title))
          .map((page) => ({ nodeId: page.nodeId, title: page.title }))
      : [],
    notes: links
      .filter((link) => link.targetType === 'binder-document' && link.targetId === target.documentId && link.sourceType === 'note')
      .flatMap((link) => {
        const noteTitle = noteTitles.get(link.sourceId)
        return noteTitle ? [{ noteId: link.sourceId, title: noteTitle, relation: link.relation }] : []
      })
  }
}

/** Moves the editor to a line (1-based) of the open page: sent by the document outline. */
export const REVEAL_EDITOR_LINE_EVENT = 'pecie:reveal-editor-line'

export type OutlineHeading = { level: number; text: string; line: number }

/** ATX headings of a Markdown body with their 1-based line, skipping fenced code blocks. */
export function extractDocumentOutline(markdown: string): OutlineHeading[] {
  const headings: OutlineHeading[] = []
  let fence: string | null = null
  markdown.split('\n').forEach((rawLine, index) => {
    const line = rawLine.replace(/\r$/, '')
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})/.exec(line)
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1][0]
      else if (fenceMatch[1][0] === fence) fence = null
      return
    }
    if (fence !== null) return
    const heading = /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/.exec(line)
    if (heading) {
      const text = heading[2].replace(/[*_`~]/g, '').trim()
      if (text) headings.push({ level: heading[1].length, text, line: index + 1 })
    }
  })
  return headings
}

/** Browsing the binder with the arrow keys opens each page but leaves the keyboard in the tree. */
export function isBrowsingBinderByKeyboard(): boolean {
  const active = document.activeElement
  return active instanceof HTMLElement && Boolean(active.closest('[role="tree"][data-navigation="keyboard"]'))
}

export function flattenVisibleNodes(nodes: BinderNode[], rootId: string, expandedFolderIds: Set<string>): VisibleBinderNode[] {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]))
  const visibleNodes: VisibleBinderNode[] = []
  const stack: Array<{ nodeId: string; depth: number; parentId: string | null }> = [{ nodeId: rootId, depth: 0, parentId: null }]

  while (stack.length > 0) {
    const current = stack.pop()
    if (!current) {
      continue
    }

    const node = nodeMap.get(current.nodeId)
    if (!node) {
      continue
    }

    const isExpanded = node.type === 'folder' ? expandedFolderIds.has(node.id) : undefined

    if (current.nodeId !== rootId) {
      visibleNodes.push({
        ...node,
        depth: current.depth,
        parentId: current.parentId,
        isExpanded
      })
    }

    if (current.nodeId !== rootId && node.type === 'folder' && !isExpanded) {
      continue
    }

    const children = node.children ?? []
    for (let index = children.length - 1; index >= 0; index -= 1) {
      stack.push({
        nodeId: children[index],
        depth: current.depth + 1,
        parentId: node.id
      })
    }
  }

  return visibleNodes
}

export function getInitialExpandedFolderIds(nodes: BinderNode[], rootId: string, lazyThreshold = 1000): Set<string> {
  const folderIds = nodes.filter((node) => node.type === 'folder').map((node) => node.id)
  if (nodes.length <= lazyThreshold) {
    return new Set(folderIds)
  }

  const nodeMap = new Map(nodes.map((node) => [node.id, node]))
  const expandedIds = new Set<string>([rootId])
  const stack: Array<{ nodeId: string; ancestorFolderIds: string[] }> = [{ nodeId: rootId, ancestorFolderIds: [rootId] }]

  while (stack.length > 0) {
    const current = stack.pop()
    if (!current) {
      continue
    }

    const node = nodeMap.get(current.nodeId)
    if (!node) {
      continue
    }

    if (current.nodeId !== rootId && node.type === 'document') {
      current.ancestorFolderIds.forEach((folderId) => expandedIds.add(folderId))
      return expandedIds
    }

    const nextAncestors = node.type === 'folder' ? [...current.ancestorFolderIds, node.id] : current.ancestorFolderIds
    const children = node.children ?? []
    for (let index = children.length - 1; index >= 0; index -= 1) {
      stack.push({
        nodeId: children[index],
        ancestorFolderIds: nextAncestors
      })
    }
  }

  return expandedIds
}

export function getInsertionOptions(
  locale: SupportedLocale,
  selectedNode: VisibleBinderNode | null,
  rootId: string
): Array<{ value: 'inside-end' | 'inside-start' | 'before' | 'after'; label: string }> {
  if (!selectedNode) {
    return [
      { value: 'inside-end', label: t(locale, 'newNodePositionEnd') },
      { value: 'inside-start', label: t(locale, 'newNodePositionStart') }
    ]
  }

  const options: Array<{ value: 'inside-end' | 'inside-start' | 'before' | 'after'; label: string }> = []
  if (selectedNode.type === 'folder' || selectedNode.id === rootId) {
    options.push({ value: 'inside-start', label: t(locale, 'newNodePositionStart') })
    options.push({ value: 'inside-end', label: t(locale, 'newNodePositionEnd') })
  }

  options.push({ value: 'before', label: t(locale, 'newNodePositionBefore') })
  options.push({ value: 'after', label: t(locale, 'newNodePositionAfter') })

  return options
}

/** The text a new page starts with, in the language of the project, which is the one Pecie writes it in. */
export function getTemplatePreview(title: string, template: BinderTemplateId, language: string): string {
  return createInitialDocumentBody(title.trim() || projectTemplateText(language).newDocument, template, language)
}

export function isSupportNoteNode(node: Pick<BinderNode, 'type' | 'path'> | null | undefined): boolean {
  return node?.type === 'document' && typeof node.path === 'string' && node.path.startsWith('research/notes/')
}

export function sanitizeRenderedMarkdown(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<(iframe|object|embed)[\s\S]*?>[\s\S]*?<\/\1>/gi, '')
    .replace(/\son[a-z]+="[^"]*"/gi, '')
    .replace(/\son[a-z]+='[^']*'/gi, '')
    .replace(/javascript:/gi, '')
}

export function formatFileSize(sizeBytes: number, locale: SupportedLocale): string {
  const formatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: sizeBytes >= 1024 * 1024 ? 1 : 0
  })

  if (sizeBytes >= 1024 * 1024) {
    return `${formatter.format(sizeBytes / (1024 * 1024))} MB`
  }

  if (sizeBytes >= 1024) {
    return `${formatter.format(sizeBytes / 1024)} KB`
  }

  return `${formatter.format(sizeBytes)} B`
}

export function replaceEditorSelection(
  editor: Monaco.editor.IStandaloneCodeEditor,
  nextText: string,
  selectionStartOffset: number,
  selectionEndOffset: number
): void {
  const model = editor.getModel()
  const selection = editor.getSelection()
  if (!model || !selection) {
    return
  }

  const rangeStartOffset = model.getOffsetAt(selection.getStartPosition())

  editor.pushUndoStop()
  editor.executeEdits('pecie-markdown-toolbar', [
    {
      range: selection,
      text: nextText,
      forceMoveMarkers: true
    }
  ])

  const updatedModel = editor.getModel()
  if (!updatedModel) {
    return
  }

  const nextStart = updatedModel.getPositionAt(rangeStartOffset + selectionStartOffset)
  const nextEnd = updatedModel.getPositionAt(rangeStartOffset + selectionEndOffset)
  editor.setSelection({
    startLineNumber: nextStart.lineNumber,
    startColumn: nextStart.column,
    endLineNumber: nextEnd.lineNumber,
    endColumn: nextEnd.column
  })
  editor.focus()
  editor.pushUndoStop()
}

export function wrapSelection(
  editor: Monaco.editor.IStandaloneCodeEditor,
  prefix: string,
  suffix: string,
  placeholder: string
): void {
  const model = editor.getModel()
  const selection = editor.getSelection()
  if (!model || !selection) {
    return
  }

  const selectedText = model.getValueInRange(selection)
  if (selectedText.length > 0) {
    const text = `${prefix}${selectedText}${suffix}`
    replaceEditorSelection(editor, text, prefix.length, prefix.length + selectedText.length)
    return
  }

  const text = `${prefix}${placeholder}${suffix}`
  replaceEditorSelection(editor, text, prefix.length, prefix.length + placeholder.length)
}

export function prependLines(
  editor: Monaco.editor.IStandaloneCodeEditor,
  prefixFactory: (index: number) => string,
  placeholder: string
): void {
  const model = editor.getModel()
  const selection = editor.getSelection()
  if (!model || !selection) {
    return
  }

  const selectedText = model.getValueInRange(selection)
  const base = selectedText.length > 0 ? selectedText : placeholder
  const text = base
    .split('\n')
    .map((line, index) => `${prefixFactory(index)}${line}`)
    .join('\n')

  replaceEditorSelection(editor, text, 0, text.length)
}

/**
 * Gives the selected text a font of the catalog (`null` gives it back the default font). The new
 * text stays selected, so choosing another font replaces this one.
 */
export function applyFontToSelection(editor: Monaco.editor.IStandaloneCodeEditor, fontId: string | null, placeholder: string): void {
  const model = editor.getModel()
  const selection = editor.getSelection()
  if (!model || !selection) {
    return
  }
  const selectedText = model.getValueInRange(selection)
  if (!selectedText && !fontId) {
    return
  }
  const text = applyFont(selectedText || placeholder, fontId)
  replaceEditorSelection(editor, text, 0, text.length)
}

/** List marks, headings and quotation marks stay outside the words that get a style. */
const LINE_MARKS = /^\s*(?:(?:[-*+]|\d+[.)]|#{1,6}|>)\s+)+/

/**
 * Gives a named style to the selection: a paragraph style to the whole paragraphs it touches, a text style to its
 * words. `null` takes away the style of the words, or else of the paragraph, at the cursor.
 */
export function applyTextStyleToSelection(
  editor: Monaco.editor.IStandaloneCodeEditor,
  style: { id: string; kind: 'paragraph' | 'text' } | null,
  placeholder: string
): void {
  const model = editor.getModel()
  const selection = editor.getSelection()
  if (!model || !selection) {
    return
  }
  const first = selection.startLineNumber
  // A selection that ends at the beginning of a line does not touch that line.
  const last = selection.endLineNumber > first && selection.endColumn === 1 ? selection.endLineNumber - 1 : selection.endLineNumber
  const change = (range: Monaco.IRange, text: string, next: Monaco.IRange): void => {
    editor.pushUndoStop()
    editor.executeEdits('pecie-text-style', [{ range, text, forceMoveMarkers: true }])
    editor.setSelection(next)
    editor.revealRangeInCenterIfOutsideViewport(next)
    editor.pushUndoStop()
    editor.focus()
  }

  if (style?.kind !== 'paragraph') {
    const lines: string[] = []
    const changed: { number: number; start: number; end: number }[] = []
    for (let number = first; number <= last; number += 1) {
      const line = model.getLineContent(number)
      const start = number === first ? selection.startColumn - 1 : 0
      const end = number === selection.endLineNumber ? selection.endColumn - 1 : line.length
      const from = first === last ? start : Math.max(start, LINE_MARKS.exec(line)?.[0].length ?? 0)
      const words =
        first !== last && line.slice(from, end).trim() === ''
          ? undefined
          : applyWordStyle(line, from, Math.max(from, end), style?.id ?? null, placeholder)
      lines.push(words ? line.slice(0, words.start) + words.text + line.slice(words.end) : line)
      if (words) changed.push({ number, start: words.selectionStart + 1, end: words.selectionEnd + 1 })
    }
    const from = changed[0]
    const to = changed.at(-1)
    if (from && to) {
      change({ startLineNumber: first, startColumn: 1, endLineNumber: last, endColumn: model.getLineMaxColumn(last) }, lines.join('\n'), {
        startLineNumber: from.number,
        startColumn: from.start,
        endLineNumber: to.number,
        endColumn: to.end
      })
      return
    }
    if (style) {
      return
    }
  }

  const { firstLine, lastLine, lines, cursorLine } = applyParagraphStyle(model.getLinesContent().join('\n'), first - 1, last - 1, style?.id ?? null)
  const range = { startLineNumber: firstLine + 1, startColumn: 1, endLineNumber: lastLine + 1, endColumn: model.getLineMaxColumn(lastLine + 1) }
  const text = lines.join('\n')
  if (text === model.getValueInRange(range, 1)) {
    editor.focus()
    return
  }
  const cursor = { lineNumber: firstLine + 1 + cursorLine, column: (lines[cursorLine]?.length ?? 0) + 1 }
  change(range, text, {
    startLineNumber: cursor.lineNumber,
    startColumn: cursor.column,
    endLineNumber: cursor.lineNumber,
    endColumn: cursor.column
  })
}

export function applyMarkdownFormat(
  editor: Monaco.editor.IStandaloneCodeEditor,
  action: Exclude<EditorFormatAction, 'table'>,
  placeholders: Record<Exclude<EditorFormatAction, 'table'>, string>
): void {
  if (action === 'heading') {
    prependLines(editor, () => '# ', placeholders.heading)
    return
  }

  if (action === 'bold') {
    wrapSelection(editor, '**', '**', placeholders.bold)
    return
  }

  if (action === 'italic') {
    wrapSelection(editor, '_', '_', placeholders.italic)
    return
  }

  if (action === 'underline') {
    wrapSelection(editor, '<u>', '</u>', placeholders.underline)
    return
  }

  if (action === 'strikethrough') {
    wrapSelection(editor, '~~', '~~', placeholders.strikethrough)
    return
  }

  if (action === 'bullets') {
    prependLines(editor, () => '- ', placeholders.bullets)
    return
  }

  if (action === 'numbered') {
    prependLines(editor, (index) => `${index + 1}. `, placeholders.numbered)
    return
  }

  if (action === 'checklist') {
    prependLines(editor, () => '- [ ] ', placeholders.checklist)
    return
  }

  if (action === 'quote') {
    prependLines(editor, () => '> ', placeholders.quote)
    return
  }

  if (action === 'citation') {
    wrapSelection(editor, '“', '”', placeholders.citation)
    return
  }

  if (action === 'footnote') {
    const placeholder = placeholders.footnote
    const footnote = `[^1]`
    const definition = `\n\n[^1]: ${placeholder}`
    wrapSelection(editor, footnote, definition, placeholder)
    return
  }

  if (action === 'link') {
    const placeholder = placeholders.link
    wrapSelection(editor, `[`, '](https://example.com)', placeholder)
    return
  }

  if (action === 'image') {
    const placeholder = placeholders.image
    wrapSelection(editor, '![', '](images/image.jpg)', placeholder)
    return
  }

  if (action === 'inlineCode') {
    wrapSelection(editor, '`', '`', placeholders.inlineCode)
    return
  }

  if (action === 'codeBlock') {
    wrapSelection(editor, '```text\n', '\n```', placeholders.codeBlock)
    return
  }

  if (action === 'highlight') {
    wrapSelection(editor, '==', '==', placeholders.highlight)
    return
  }

  if (action === 'superscript') {
    wrapSelection(editor, '^', '^', placeholders.superscript)
    return
  }

  if (action === 'subscript') {
    wrapSelection(editor, '~', '~', placeholders.subscript)
  }
}

export function insertMarkdownTable(
  editor: Monaco.editor.IStandaloneCodeEditor,
  rows: number,
  columns: number,
  cellLabel: string,
  headerLabel: string
): void {
  const safeRows = Math.max(1, rows)
  const safeColumns = Math.max(1, columns)
  const header = Array.from({ length: safeColumns }, (_, index) => `${headerLabel} ${index + 1}`)
  const separator = Array.from({ length: safeColumns }, () => '---')
  const body = Array.from({ length: safeRows }, () =>
    Array.from({ length: safeColumns }, (_, index) => `${cellLabel} ${index + 1}`)
  )
  const lines = [
    `| ${header.join(' | ')} |`,
    `| ${separator.join(' | ')} |`,
    ...body.map((row) => `| ${row.join(' | ')} |`)
  ]

  replaceEditorSelection(editor, `${lines.join('\n')}\n`, 0, lines.join('\n').length)
}

export async function logEvent(
  level: 'info' | 'warn' | 'error',
  category: 'renderer' | 'main' | 'project' | 'settings' | 'export' | 'navigation' | 'bug-report',
  event: string,
  message: string,
  context?: Record<string, string | number | boolean | null>
): Promise<void> {
  await window.pecie.invokeSafe('log:event', {
    level,
    category,
    event,
    message,
    context
  })
}

export function pathLabel(projectPath: string): string {
  return projectPath.split('/').at(-1) ?? projectPath
}

export function formatTemplateLabel(locale: SupportedLocale, templateId: TemplateId): string {
  return t(locale, `template_${templateId}`)
}

export function formatTemplateDescription(locale: SupportedLocale, templateId: TemplateId): string {
  return t(locale, `template_${templateId}_desc`)
}

export function formatTemplateBestFor(locale: SupportedLocale, templateId: TemplateId): string {
  return t(locale, `template_${templateId}_fit`)
}

export function formatTemplateStructure(locale: SupportedLocale, templateId: TemplateId): string {
  return t(locale, `template_${templateId}_structure`)
}

export function formatTemplateOutcome(locale: SupportedLocale, templateId: TemplateId): string {
  return t(locale, `template_${templateId}_outcome`)
}

export function formatNodeType(locale: SupportedLocale, nodeType: BinderNode['type'] | undefined): string {
  if (nodeType === 'document') {
    return t(locale, 'nodeTypeDocumentShort')
  }

  if (nodeType === 'folder') {
    return t(locale, 'nodeTypeFolderShort')
  }

  return t(locale, 'notAvailable')
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`
}

export function createToast(message: string, tone: 'success' | 'info' | 'error' = 'success') {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    message,
    tone
  }
}

export function formatSessionDuration(startMs: number): string {
  const elapsed = Math.floor((Date.now() - startMs) / 1000)
  const hours = Math.floor(elapsed / 3600)
  const minutes = Math.floor((elapsed % 3600) / 60)
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

/** The dictionary key that explains each project health problem in plain words. */
export const PROJECT_PROBLEM_KEYS: Record<ProjectHealthProblem, string> = {
  'manifest-missing': 'recoveryProblemManifestMissing',
  'manifest-invalid': 'recoveryProblemManifestInvalid',
  'project-missing': 'recoveryProblemProjectMissing',
  'project-invalid': 'recoveryProblemProjectInvalid',
  'binder-missing': 'recoveryProblemBinderMissing',
  'binder-invalid': 'recoveryProblemBinderInvalid'
}

/** The dictionary key of each error the main process reports with a code. */
const USER_ERROR_KEYS: Record<UserErrorCode, string> = {
  'project-exists': 'errorProjectExists',
  'project-structure-unavailable': 'errorProjectStructureUnavailable',
  'policy-publishers': 'policyPublishersFixed',
  'project-extension-required': 'errorProjectExtensionRequired',
  'project-busy': 'errorProjectBusy',
  'node-folder-only': 'errorNodeFolderOnly',
  'transfer-notes-only': 'errorTransferNotesOnly',
  'document-not-found': 'errorDocumentNotFound',
  'node-not-found': 'errorNodeNotFound',
  'root-immovable': 'errorRootImmovable',
  'root-undeletable': 'errorRootUndeletable',
  'move-into-descendant': 'errorMoveIntoDescendant',
  'milestone-no-changes': 'errorMilestoneNoChanges',
  'export-no-documents': 'errorExportNoDocuments',
  'export-failed': 'errorExportFailed',
  'export-template-error': 'errorExportTemplate',
  'export-outside-folder': 'errorExportOutsideFolder',
  'export-profile-invalid': 'errorExportProfileInvalid',
  'citation-profile-invalid': 'errorCitationProfileInvalid',
  'export-component-missing': 'errorExportComponentMissing',
  'privacy-needs-project': 'errorPrivacyNeedsProject',
  'image-format': 'errorImageFormat',
  'image-not-file': 'errorImageNotFile',
  'image-too-large': 'errorImageTooLarge',
  'saved-search-invalid': 'errorSavedSearchInvalid',
  'tag-invalid': 'errorTagInvalid',
  'tag-exists': 'errorTagExists',
  'reset-confirmation-mismatch': 'errorResetConfirmationMismatch',
  'plugin-not-found': 'errorPluginNotFound',
  'research-item-not-found': 'errorResearchItemNotFound'
}

/**
 * What to tell the reader about a failure: the sentence for the error's code in their language, or
 * the given fallback when the error carries no code (its technical text goes to the logs, not here).
 */
export function describeError(locale: SupportedLocale, error: unknown, fallbackKey: string): string {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  const coded = readUserError(message)
  if (coded) return t(locale, USER_ERROR_KEYS[coded.code], coded.params)
  // Errors raised here in the interface are already written for the reader; those from the main
  // process without a code are technical.
  return message && !message.startsWith('Error invoking remote method') ? message : t(locale, fallbackKey)
}

/** A line of an export log, with any coded error in it turned into the reader's language. */
export function localizeLogLine(locale: SupportedLocale, line: string): string {
  const coded = readUserError(line)
  return coded ? t(locale, USER_ERROR_KEYS[coded.code], coded.params) : line
}

/** The name of an export profile; the ones Pecie creates are named in the reader's language. */
export function exportProfileLabel(locale: SupportedLocale, profile: { id: string; label: string }): string {
  const known = defaultExportProfileName(profile)
  if (!known) return profile.label
  const format =
    known.variant === 'markdown-pdf'
      ? t(locale, 'exportFormatMarkdownPdf')
      : known.variant === 'txt'
        ? t(locale, 'exportFormatPlainText')
        : formatLabel(known.variant)
  return `${t(locale, `template_${known.template}`)} - ${format}`
}

/** The name of a citation profile; the one Pecie creates is named in the reader's language. */
export const citationProfileLabel = (locale: SupportedLocale, profile: { label: string }): string =>
  profile.label === 'Default citation profile' ? t(locale, 'citationProfileDefaultName') : profile.label

/** A version's name in the timeline; one saved without a name (or with the old placeholder) gets a translated one. */
export function timelineEventLabel(locale: SupportedLocale, label: string): string {
  const name = label.trim()
  return name && name !== 'Versione senza etichetta' ? name : t(locale, 'timelineUntitledVersion')
}
