import { createHash } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import path from 'node:path'

import {
  countWords,
  DOCUMENT_STATUSES,
  documentKind,
  documentMatchesFilters,
  exportFileExtension,
  slugify,
  wordMatcher
} from '@pecie/domain'
import {
  readUserError,
  validateTimelineSnapshot,
  type AssistantAccess,
  type AuthorProfile,
  type BinderDocument,
  type DocumentRecord,
  type ProjectMetadata,
  type TimelineEventRecord
} from '@pecie/schemas'

import type { MainProcessText } from '../app/main-process-text'
import type { CitationService } from '../citations/citation-service'
import type { ProjectFileSystem } from '../fs/project-file-system'
import type { HistoryService } from '../history/history-service'
import type { ExportService } from '../project/export-service'
import type { ProjectLock } from '../project/project-lock'
import { oneLine, PAGE_LIMITS, type ProjectService } from '../project/project-service'
import type { ResearchService } from '../research/research-service'
import { ToolError, type McpTool } from './protocol'

/**
 * The tools an AI assistant gets on one project. They use the services of the app, so pages, search
 * filters, milestones and exports follow the same rules, and nothing here deletes, moves or leaves
 * the project folder.
 *
 * Reading writes nothing at all in the project. Writing is a separate permission: without it those
 * tools are not offered. What the person wrote before a change and what the change leaves are two
 * versions in the Timeline, which the person can compare and bring back.
 */

/** Text of one answer: past this a page continues with another call. */
const MAX_ANSWER_LENGTH = 100_000
const MAX_TEXT_LENGTH = 1_000_000
const MAX_TITLE_LENGTH = 200
const MAX_LISTED = 200
const EXCERPT_LENGTH = 240
const EXCERPTS_PER_PAGE = 5

type Args = Record<string, unknown>
type Schema = McpTool['inputSchema']
type Page = DocumentRecord & { status: string; tags: string[]; summary: string; updatedAt: string; words: number }

export type ProjectToolsOptions = {
  projectPath: string
  fileSystem: ProjectFileSystem
  projects: ProjectService
  history: HistoryService
  citations: CitationService
  research: ResearchService
  exports: ExportService
  lock: ProjectLock
  /** What the person allows now: they can take it back while a request waits. */
  access: () => Promise<AssistantAccess | null>
  author: () => Promise<AuthorProfile>
  text: () => Promise<MainProcessText>
  /** Tells the open app which pages changed, and whether their text did. */
  announce: (documentIds: string[], textChanged: boolean) => Promise<void>
}

const string = (description: string): object => ({ type: 'string', description })
const count = (fallback: number, maximum = MAX_LISTED): object => ({
  type: 'integer',
  minimum: 1,
  maximum,
  description: `How many to return (default ${fallback})`
})
const PAGE = string('Id of the page, as list_documents gives it')
const START_LINE = { type: 'integer', minimum: 1, maximum: 10_000_000, description: 'First line to return (default 1)' }
const START_COLUMN = { type: 'integer', minimum: 1, maximum: 10_000_000, description: 'First character of that line to return, for a line longer than one answer (default 1)' }
const STATUS = { type: 'string', enum: [...DOCUMENT_STATUSES], description: 'Status of the page' }

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
/** Takes the place of what is there, even if the Timeline keeps it. */
const REPLACE = { ...WRITE, destructiveHint: true }

const json = (value: unknown): string[] => [JSON.stringify(value)]

function tool(
  name: string,
  title: string,
  description: string,
  annotations: McpTool['annotations'],
  properties: Record<string, object>,
  required: string[],
  run: McpTool['run']
): McpTool {
  const inputSchema: Schema = { type: 'object', properties, ...(required.length > 0 ? { required } : {}), additionalProperties: false }
  return {
    name,
    title,
    description,
    inputSchema,
    annotations,
    run: async (args, signal) => {
      checkArguments(inputSchema, args)
      return run(args, signal)
    }
  }
}

/** Turns the errors of the services that a person can act on into words for the assistant. */
async function explained<T>(work: Promise<T>): Promise<T> {
  return work.catch((error: unknown) => {
    const refusal = error instanceof Error ? readUserError(error.message) : null
    throw refusal ? new ToolError(explain(refusal.code, refusal.params)) : error
  })
}

type Rule = {
  type: string
  items?: Rule & { properties?: Record<string, Rule>; required?: string[] }
  enum?: string[]
  minimum?: number
  maximum?: number
  maxLength?: number
  maxItems?: number
}

const typeOf = (value: unknown): string =>
  value === null ? 'null' : Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value

/** The part of JSON Schema the tools use, with messages an assistant can act on. */
function checkArguments(schema: { properties: Record<string, unknown>; required?: string[] }, args: Args, inside = ''): void {
  for (const name of schema.required ?? []) {
    if (args[name] === undefined) throw new ToolError(`Missing argument: ${inside}${name}`)
  }
  for (const [name, value] of Object.entries(args)) {
    const rule = schema.properties[name] as Rule | undefined
    if (!rule) throw new ToolError(`Unknown argument: ${inside}${name}`)
    checkValue(rule, value, `${inside}${name}`)
  }
}

function checkValue(rule: Rule, value: unknown, name: string): void {
  if (typeOf(value) !== rule.type) throw new ToolError(`${name} must be of type ${rule.type}`)
  if (rule.enum && !rule.enum.includes(value as string)) throw new ToolError(`${name} must be one of: ${rule.enum.join(', ')}`)
  if (typeof value === 'number' && (value < (rule.minimum ?? -Infinity) || value > (rule.maximum ?? Infinity))) {
    throw new ToolError(`${name} must be between ${rule.minimum} and ${rule.maximum}`)
  }
  if (typeof value === 'string' && value.length > (rule.maxLength ?? Infinity)) {
    throw new ToolError(`${name} must have at most ${rule.maxLength} characters`)
  }
  const { items } = rule
  if (!items) return
  if ((value as unknown[]).length > (rule.maxItems ?? Infinity)) throw new ToolError(`${name} must have at most ${rule.maxItems} items`)
  for (const [index, item] of (value as unknown[]).entries()) {
    checkValue(items, item, `${name}[${index}]`)
    if (items.properties) checkArguments({ properties: items.properties, required: items.required }, item as Args, `${name}[${index}].`)
  }
}

function explain(code: string, params: Record<string, string>): string {
  switch (code) {
    case 'document-not-found':
      return 'There is no page with that id. Use list_documents to find it.'
    case 'node-not-found':
    case 'node-folder-only':
      return 'folder_id must be the id of a folder, as list_documents gives it.'
    case 'project-busy':
      return 'Pecie is working on this project. Try again in a moment.'
    case 'export-no-documents':
      return 'The profile leaves out every page asked for: nothing to export.'
    default: {
      const details = Object.entries(params).map(([name, value]) => `${name}: ${value}`)
      return `Pecie cannot do this: ${code}${details.length > 0 ? ` (${details.join(', ')})` : ''}.`
    }
  }
}

export class ProjectTools {
  private readonly reading: McpTool[]
  private readonly writing: McpTool[]

  public constructor(private readonly options: ProjectToolsOptions) {
    this.reading = this.readTools().map((tool) => this.inTurn(this.ifAllowed(tool)))
    this.writing = [...this.writeTools().map((tool) => this.inTurn(this.ifAllowed(tool))), this.ifAllowed(this.exportTool())]
  }

  /** The tools `granted` allows, always in the same order. */
  public list(granted: AssistantAccess | null): McpTool[] {
    if (granted === null) return []
    return granted === 'write' ? [...this.reading, ...this.writing] : this.reading
  }

  private ifAllowed(tool: McpTool): McpTool {
    return {
      ...tool,
      run: async (args, signal) => {
        if (!this.list(await this.options.access()).some(({ name }) => name === tool.name)) throw new ToolError('The person turned this off in Pecie.')
        return tool.run(args, signal)
      }
    }
  }

  /** A tool that never meets a file the app is writing, nor writes over it. */
  private inTurn(tool: McpTool): McpTool {
    return {
      ...tool,
      run: (args, signal) => explained(this.options.lock.run(this.options.projectPath, () => tool.run(args, signal), signal))
    }
  }

  private readTools(): McpTool[] {
    return [
      tool(
        'list_documents',
        'List documents',
        'The binder of the project in reading order: folders, pages and notes, with the id, status, tags and number of words of each page. depth 0 is the first level. A long list comes in parts: call again with the start_item the answer gives.',
        READ,
        { start_item: { type: 'integer', minimum: 1, maximum: 10_000_000, description: 'First item to return (default 1)' } },
        [],
        async ({ start_item: start = 1 }) => {
          const { binder, pages } = await this.pages()
          const project = await this.projectData()
          const items = binderOrder(binder).map(({ node, depth }) => {
            if (node.type === 'folder') return { type: 'folder', folder_id: node.id, title: node.title, depth }
            const page = pages.get(node.documentId ?? '')
            return { type: kindOf(node.path), ...(page ? brief(page) : { document_id: node.documentId, title: node.title, missing: true }), depth }
          })
          let end = Number(start) - 1
          for (let length = 0; end < items.length; end += 1) {
            length += JSON.stringify(items[end]).length
            if (length > MAX_ANSWER_LENGTH) break
          }
          return json({
            project: { title: project.title, kind: project.documentKind, language: project.defaultLanguage },
            items: items.slice(Number(start) - 1, end),
            ...(end < items.length ? { next_start_item: end + 1 } : {})
          })
        }
      ),
      tool(
        'read_document',
        'Read a document',
        'The Markdown text of a page, with the revision update_document asks for. A long page comes in parts: call again from where next_start_line, and next_start_column if there is one, say.',
        READ,
        { document_id: PAGE, start_line: START_LINE, start_column: START_COLUMN },
        ['document_id'],
        async ({ document_id: id, start_line: line = 1, start_column: column = 1 }) => {
          const page = await this.page(String(id))
          const { text, ...position } = part(page.body, Number(line), Number(column))
          return [JSON.stringify({ ...brief(page), revision: revisionOf(page), ...position }), text]
        }
      ),
      tool(
        'search_project',
        'Search the project',
        'Finds pages by the words in their text or title, by tag, status, kind or date of last change. Everything given must match. Returns the lines that hold the words.',
        READ,
        {
          query: string('Words that must all be in the page; the beginning of a word is enough'),
          tag: string('Only pages with this tag'),
          status: STATUS,
          kind: { type: 'string', enum: ['manuscript', 'note'], description: 'Pages of the text, or notes' },
          updated_since: string('Only pages changed on this day or later (YYYY-MM-DD)'),
          milestone_id: string('Only pages changed since this milestone, as list_milestones gives it'),
          limit: count(20, 50)
        },
        [],
        async (args) => this.search(args)
      ),
      tool(
        'get_page_details',
        'Page details',
        'Status, tags, summary, place in the exports, number of words and dates of a page, without its text.',
        READ,
        { document_id: PAGE },
        ['document_id'],
        async ({ document_id: id }) => {
          const page = await this.page(String(id))
          return json({ ...brief(page), summary: page.summary, include_in_export: page.frontmatter.includeInExport !== false, created_at: page.frontmatter.createdAt })
        }
      ),
      tool(
        'list_research_notes',
        'List research notes',
        'The research notes of the project with their text, the last changed first. A note with next_start_line goes on: ask for it alone with note_id, from there.',
        READ,
        {
          query: string('Only notes with these words'),
          note_id: string('Only this note'),
          start_line: START_LINE,
          start_column: START_COLUMN,
          limit: count(20, 100)
        },
        [],
        async ({ query = '', note_id: id, start_line: line = 1, start_column: column = 1, limit = 20 }) => {
          if (id === undefined && (line !== 1 || column !== 1)) throw new ToolError('start_line and start_column need note_id.')
          const { notes } = await this.options.research.listResearchNotes({ projectPath: this.options.projectPath })
          const words = this.words(query)
          const found = notes.filter((note) => (id === undefined || note.id === id) && (!words || words.every(`${note.title}\n${note.body}`)))
          if (id !== undefined && found.length === 0) throw new ToolError('There is no such note. Use list_research_notes to find it.')
          let room = MAX_ANSWER_LENGTH
          return json({
            total: found.length,
            notes: found.slice(0, Number(limit)).map((note) => {
              const shown = part(note.body, Number(line), Number(column), room)
              room -= shown.text.length
              return { note_id: note.id, title: note.title, kind: note.kind, updated_at: note.updatedAt, ...shown }
            })
          })
        }
      ),
      tool(
        'list_references',
        'List references',
        'The bibliography of the project: key, title, authors and year of each work. Cite one in a page as [@key].',
        READ,
        { query: string('Only works with these words in the key, title or authors'), limit: count(100) },
        [],
        async ({ query = '', limit = 100 }) => {
          const { library } = await this.options.citations.loadLibrary({ projectPath: this.options.projectPath })
          const words = this.words(query)
          const found = library.entries.filter((entry) => !words || words.every(`${entry.citeKey} ${entry.title} ${entry.authorsShort}`))
          return json({
            total: found.length,
            references: found.slice(0, Number(limit)).map(({ citeKey, title, authorsShort, year, containerTitle }) => ({ key: citeKey, title, authors: authorsShort, year, in: containerTitle }))
          })
        }
      ),
      tool('list_milestones', 'List milestones', 'The milestones of the project, the last first.', READ, {}, [], async () =>
        json((await this.milestones()).map(({ id, label, createdAt }) => ({ milestone_id: id, label, created_at: createdAt })))
      ),
      tool(
        'get_word_counts',
        'Word counts',
        'Words of the project: in the pages of the text, in the notes and by status. list_documents gives those of each page.',
        READ,
        {},
        [],
        async () => {
          const { binder, pages } = await this.pages()
          const all = binderOrder(binder).flatMap(({ node }) => pages.get(node.documentId ?? '') ?? [])
          const text = all.filter((page) => kindOf(page.path) === 'page')
          const total = (list: Page[]): number => list.reduce((sum, page) => sum + page.words, 0)
          return json({
            text: total(text),
            notes: total(all) - total(text),
            by_status: Object.fromEntries([...new Set(text.map(({ status }) => status))].map((status) => [status, total(text.filter((page) => page.status === status))]))
          })
        }
      )
    ]
  }

  private writeTools(): McpTool[] {
    const text = string('Markdown text of the page')
    const title = string('Title of the page')
    return [
      tool(
        'create_document',
        'Create a document',
        'Adds a page at the end of a folder of the binder. Without text the page starts with its title as a heading.',
        WRITE,
        { title, text, folder_id: string('Id of the folder, as list_documents gives it; the first level when left out') },
        ['title'],
        async (args) => {
          const pageTitle = titleOf(args.title)
          const body = args.text === undefined ? undefined : textOf(args.text)
          return this.change(async () => {
            const { binder } = await this.options.projects.loadDocuments(this.options.projectPath)
            const { createdNode } = await this.options.projects.addBinderNode({
              projectPath: this.options.projectPath,
              parentId: args.folder_id === undefined ? binder.rootId : String(args.folder_id),
              nodeType: 'document',
              title: pageTitle
            })
            const id = createdNode.documentId ?? ''
            if (body !== undefined) await this.save(id, pageTitle, body)
            return this.changed(id, pageTitle, true)
          })
        }
      ),
      tool(
        'update_document',
        'Change a document',
        'Changes the text or the title of a page. Give the revision read_document returned: when the person changed the page meanwhile, nothing is written. For a small change use replacements; text takes the place of the whole page.',
        REPLACE,
        {
          document_id: PAGE,
          revision: string('Revision of the page, as read_document gave it'),
          title,
          text,
          replacements: {
            type: 'array',
            description: 'Changes in the text, applied in order',
            items: {
              type: 'object',
              properties: {
                find: string('Text to replace, exactly as it is in the page; it must be there once'),
                replace: string('What takes its place; empty to remove it')
              },
              required: ['find', 'replace']
            }
          }
        },
        ['document_id', 'revision'],
        async (args) => {
          if (args.text !== undefined && args.replacements !== undefined) throw new ToolError('Give either text or replacements, not both.')
          if (args.text === undefined && args.replacements === undefined && args.title === undefined) throw new ToolError('Nothing to change: give text, replacements or title.')
          return this.change(async () => {
            const page = await this.page(String(args.document_id))
            if (revisionOf(page) !== args.revision) throw new ToolError('The page changed since you read it. Read it again, then make your change on the new text.')
            const pageTitle = args.title === undefined ? page.title : titleOf(args.title)
            const body = args.text === undefined ? replaced(page.body, (args.replacements ?? []) as Replacement[]) : textOf(args.text)
            await this.save(page.documentId, pageTitle, body)
            return this.changed(page.documentId, pageTitle, pageTitle !== page.title || body.trim() !== page.body.trim())
          })
        }
      ),
      tool(
        'set_page_details',
        'Set page details',
        'Sets the status, tags, summary or place in the exports of a page, without touching its text. Tags take the place of the ones there.',
        { ...REPLACE, idempotentHint: true },
        {
          document_id: PAGE,
          status: STATUS,
          tags: { type: 'array', maxItems: PAGE_LIMITS.tags, items: { type: 'string', maxLength: PAGE_LIMITS.tag }, description: 'Every tag the page should have' },
          summary: { ...string('What the page is about; empty to remove it'), maxLength: PAGE_LIMITS.summary },
          include_in_export: { type: 'boolean', description: 'Whether exports of the project take this page' }
        },
        ['document_id'],
        async ({ document_id: id, status, tags, summary, include_in_export: includeInExport }) =>
          this.change(async () => {
            const { document } = await this.options.projects.updateDocumentMetadata({
              projectPath: this.options.projectPath,
              documentId: String(id),
              status: status as string | undefined,
              tags: tags as string[] | undefined,
              summary: summary as string | undefined,
              includeInExport: includeInExport as boolean | undefined
            })
            return this.changed(document.documentId, document.title, false)
          })
      ),
      tool(
        'create_milestone',
        'Create a milestone',
        'Marks the project as it is now with a milestone in the Timeline.',
        WRITE,
        { label: string('Name of the milestone, for example "First draft"') },
        ['label'],
        async ({ label }) => {
          const { event } = await this.options.history.createMilestone({
            projectPath: this.options.projectPath,
            label: titleOf(label),
            authorProfile: await this.options.author()
          })
          await this.options.announce([], false)
          return json({ milestone_id: event.timelineEventId, label: event.label, created_at: event.createdAt })
        }
      )
    ]
  }

  /** Not in turn: an export can take minutes, and the person keeps writing meanwhile. */
  private exportTool(): McpTool {
    return tool(
      'export_project',
      'Export the project',
      'Exports the project, or one page of it, with one of its export profiles. The file goes in the exports folder of the project and never replaces another one.',
      WRITE,
      { profile_id: string('Id of the profile; the default one of the project when left out'), document_id: string('Only this page') },
      [],
      async ({ profile_id: profileId, document_id: documentId }, signal) =>
        explained(this.export(profileId as string | undefined, documentId as string | undefined, signal))
    )
  }

  private async projectData(): Promise<ProjectMetadata> {
    return this.options.fileSystem.readJson<ProjectMetadata>(this.options.projectPath, 'project.json')
  }

  private async pages(): Promise<{ binder: BinderDocument; pages: Map<string, Page> }> {
    const { binder, documents } = await this.options.projects.loadDocuments(this.options.projectPath)
    return { binder, pages: new Map(documents.map((document) => [document.documentId, toPage(document)])) }
  }

  private async page(documentId: string): Promise<Page> {
    return toPage((await this.options.projects.loadDocument({ projectPath: this.options.projectPath, documentId })).document)
  }

  /** The Timeline as the app left it: asking the history service would create the files that are missing. */
  private async milestones(): Promise<Array<{ id: string; label: string; createdAt: string }>> {
    const events = await this.options.fileSystem
      .readJson(this.options.projectPath, 'history/timeline.json')
      .then((timeline) => validateTimelineSnapshot(timeline).events)
      .catch((): TimelineEventRecord[] => [])
    return events
      .filter((event) => event.kind === 'milestone')
      .map((event) => ({ id: event.timelineEventId, label: event.label, createdAt: event.createdAt }))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
  }

  /** The words of a query; undefined for an empty one. */
  private words(query: unknown): ReturnType<typeof wordMatcher> {
    if (!String(query).trim()) return undefined
    const words = wordMatcher(String(query))
    if (!words) throw new ToolError('query holds no word to look for.')
    return words
  }

  private async search(args: Args): Promise<string[]> {
    const { query = '', tag = '', status = '', kind = '', updated_since: since = '', milestone_id: milestoneId = '', limit = 20 } = args
    if (since && !isDay(String(since))) throw new ToolError('updated_since must be a day written as YYYY-MM-DD.')
    const milestones = await this.milestones()
    if (milestoneId && !milestones.some(({ id }) => id === milestoneId)) throw new ToolError('There is no milestone with that id. Use list_milestones to find it.')
    const words = this.words(query)
    const filters = { tag: String(tag), status: String(status), nodeType: kind as '' | 'manuscript' | 'note', updatedSince: String(since), milestoneId: String(milestoneId) }
    const { binder, pages } = await this.pages()
    const found = binderOrder(binder)
      .flatMap(({ node }) => pages.get(node.documentId ?? '') ?? [])
      .filter((page) => documentMatchesFilters(page, filters, milestones) && (!words || words.every(page.body) || words.every(page.title)))
    return json({
      total: found.length,
      pages: found.slice(0, Number(limit)).map((page) => ({
        ...brief(page),
        ...(words
          ? {
              matches: page.body
                .split('\n')
                .flatMap((line, index) => (words.some(line) ? [{ line: index + 1, text: line.trim().slice(0, EXCERPT_LENGTH) }] : []))
                .slice(0, EXCERPTS_PER_PAGE)
            }
          : {})
      }))
    })
  }

  /** Runs a change to the pages, after a version of what the person wrote since the last one. */
  private async change<T>(work: () => Promise<T>): Promise<T> {
    if (await this.options.history.hasUnrecordedChanges(this.options.projectPath)) {
      await this.version((await this.options.text()).assistantBefore)
    }
    return work()
  }

  private async version(label: string): Promise<void> {
    await this.options.history.createCheckpoint({
      projectPath: this.options.projectPath,
      reason: 'manual-action',
      label,
      authorProfile: await this.options.author()
    })
  }

  private async save(documentId: string, title: string, body: string): Promise<void> {
    await this.options.projects.saveDocument({
      projectPath: this.options.projectPath,
      documentId,
      title,
      body,
      authorProfile: await this.options.author(),
      saveMode: 'autosave'
    })
  }

  /** Tells the app, records the version a change leaves and answers with the page as it is now. */
  private async changed(documentId: string, title: string, textChanged: boolean): Promise<string[]> {
    await this.options.announce([documentId], textChanged)
    await this.version((await this.options.text()).assistantChange.replace('{{title}}', () => title)).catch(() => {
      throw new ToolError('The page was changed, but Pecie could not record its version in the Timeline. Do not make the change again.')
    })
    const page = await this.page(documentId)
    return json({ ...brief(page), revision: revisionOf(page) })
  }

  private async export(profileId: string | undefined, documentId: string | undefined, signal?: AbortSignal): Promise<string[]> {
    const { projectPath, exports } = this.options
    const { profiles, defaultProfileId } = await exports.listProfiles({ projectPath })
    const profile = profiles.find(({ id }) => id === (profileId ?? defaultProfileId))
    if (!profile) throw new ToolError(`There is no such profile. The profiles of this project are: ${profiles.map(({ id, label }) => `${id} (${label})`).join(', ')}.`)
    const title = documentId === undefined ? (await this.projectData()).title : (await this.page(documentId)).title
    const file = await this.newFile(`exports/out/${slugify(title) || 'pecie'}-${slugify(profile.id)}`, exportFileExtension(profile.format))
    const { success, log } = await exports.exportDocument(
      {
        projectPath,
        format: profile.format,
        outputPath: file.path,
        profileId: profile.id,
        scope: documentId === undefined ? 'whole-project' : 'current-document',
        documentId
      },
      signal
    )
    if (success) return json({ file: file.name, profile_id: profile.id, format: profile.format })
    await rm(file.path, { force: true })
    signal?.throwIfAborted()
    const refusal = readUserError(log.join(' '))
    throw new ToolError(
      refusal
        ? withoutPlaces(explain(refusal.code, refusal.params), projectPath)
        : `The export failed: ${withoutPlaces(log.join('\n'), projectPath) || 'nothing more is known.'}`
    )
  }

  /** Makes an empty file with the first free name: so nobody else can take it meanwhile, and no file is ever replaced. */
  private async newFile(name: string, extension: string): Promise<{ name: string; path: string }> {
    for (let copy = 1; ; copy += 1) {
      const candidate = `${name}${copy > 1 ? `-${copy}` : ''}.${extension}`
      const target = this.options.fileSystem.resolveProjectPath(this.options.projectPath, candidate)
      await mkdir(path.dirname(target), { recursive: true })
      try {
        await writeFile(target, '', { flag: 'wx' })
        return { name: candidate, path: target }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      }
    }
  }
}

/**
 * A message without the command that ran and the folders of the computer, which hold the name of the person.
 * Folders known by name go first: they can hold spaces.
 */
function withoutPlaces(message: string, projectPath: string): string {
  return [projectPath, tmpdir(), homedir()]
    .reduce((text, place) => text.replaceAll(`${place}${path.sep}`, ''), message.replace(/^Command failed:.*$/gm, ''))
    .replace(/\bfile:\/\/[^\s"'<>|]*\//g, '')
    .replace(/(?<![\w/.-])(?:[A-Za-z]:)?(?:[\\/][^\s\\/"'<>|:*?]+)+[\\/]([^\s\\/"'<>|:*?]+)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

type Replacement = { find: string; replace: string }

function replaced(body: string, replacements: Replacement[]): string {
  return replacements.reduce((text, { find, replace }, index) => {
    const at = find ? text.indexOf(find) : -1
    if (at < 0) throw new ToolError(`replacements[${index}].find is not in the page. Nothing was changed.`)
    if (text.indexOf(find, at + 1) >= 0) throw new ToolError(`replacements[${index}].find is in the page more than once: make it longer. Nothing was changed.`)
    return textOf(text.slice(0, at) + replace + text.slice(at + find.length))
  }, body)
}

function titleOf(value: unknown): string {
  const title = oneLine(String(value))
  if (!title) throw new ToolError('The title is empty.')
  if (title.length > MAX_TITLE_LENGTH) throw new ToolError(`The title is longer than ${MAX_TITLE_LENGTH} characters.`)
  return title
}

function textOf(value: unknown): string {
  const text = String(value).replace(/\r\n?/g, '\n')
  if (text.length > MAX_TEXT_LENGTH) throw new ToolError(`The text is longer than ${MAX_TEXT_LENGTH} characters: split it in more pages.`)
  return text
}

type Part = { text: string; lines: number; next_start_line?: number; next_start_column?: number }

/** The lines of `text` from a position that fit in `room`, and where to continue. */
function part(text: string, line: number, column: number, room = MAX_ANSWER_LENGTH): Part {
  const lines = text.split('\n')
  if (line > lines.length) throw new ToolError(`There are ${lines.length} lines.`)
  const left = [lines[line - 1].slice(column - 1), ...lines.slice(line)]
  let taken = 0
  for (let length = 0; taken < left.length; taken += 1) {
    length += left[taken].length + 1
    if (length > room) break
  }
  if (taken === left.length) return { text: left.join('\n'), lines: lines.length }
  if (taken > 0 || room < MAX_ANSWER_LENGTH) return { text: left.slice(0, taken).join('\n'), lines: lines.length, next_start_line: line + taken }
  // One line longer than an answer: cut inside it, never between the two halves of a character.
  const cut = /[\uD800-\uDBFF]/.test(left[0][room - 1]) ? room - 1 : room
  return { text: left[0].slice(0, cut), lines: lines.length, next_start_line: line, next_start_column: column + cut }
}

/** Whether `value` is a day that exists, written as YYYY-MM-DD. */
function isDay(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) && value.length === 10
}

const kindOf = (path: string | undefined): 'page' | 'note' => (documentKind(path ?? '') === 'note' ? 'note' : 'page')

function toPage(document: DocumentRecord): Page {
  const { status, tags, summary, updatedAt } = document.frontmatter
  return {
    ...document,
    status: typeof status === 'string' ? status : 'draft',
    tags: Array.isArray(tags) ? tags : [],
    summary: typeof summary === 'string' ? summary : '',
    updatedAt: typeof updatedAt === 'string' ? updatedAt : '',
    words: countWords(document.body)
  }
}

const brief = ({ documentId, title, status, tags, words, updatedAt }: Page): object => ({
  document_id: documentId,
  title,
  status,
  tags,
  words,
  updated_at: updatedAt
})

/** Changes with anything a person or an assistant can change in the page. */
const revisionOf = ({ title, body, frontmatter }: DocumentRecord): string =>
  createHash('sha256').update(JSON.stringify([title, body, frontmatter])).digest('hex').slice(0, 16)

/** The binder from its first level down, without the root. */
function binderOrder({ rootId, nodes }: BinderDocument): Array<{ node: BinderDocument['nodes'][number]; depth: number }> {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const below = (id: string, depth: number): ReturnType<typeof binderOrder> =>
    (byId.get(id)?.children ?? []).flatMap((childId) => {
      const node = byId.get(childId)
      return node ? [{ node, depth }, ...below(childId, depth + 1)] : []
    })
  return below(rootId, 0)
}
