import { mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'

import type { AssistantAccess } from '@pecie/schemas'

import { mainProcessText } from '../app/main-process-text'
import { CitationService } from '../citations/citation-service'
import { HistoryService } from '../history/history-service'
import { ExportService } from '../project/export-service'
import { ProjectLock } from '../project/project-lock'
import { NO_INDEX, ProjectService } from '../project/project-service'
import { ResearchService } from '../research/research-service'
import { EnclosedProjectFileSystem } from './enclosed-file-system'
import { ProjectTools } from './project-tools'
import { ToolError } from './protocol'

const AUTHOR = { authorId: 'me', name: 'Ada', role: 'writer', preferredLanguage: 'en-US' } as const

let folder: string
let projectPath: string
let projects: ProjectService
let history: HistoryService
let research: ResearchService
let exports: ExportService
let announce: Mock<[string[], boolean], Promise<void>>
let granted: AssistantAccess | null

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'pecie-tools-'))
  const fileSystem = new EnclosedProjectFileSystem()
  history = new HistoryService(fileSystem)
  projects = new ProjectService(fileSystem, NO_INDEX, undefined, history)
  research = new ResearchService(fileSystem)
  exports = new ExportService(fileSystem)
  announce = vi.fn<[string[], boolean], Promise<void>>(async () => undefined)
  granted = 'write'
  // The app makes the project, with files that may be links; the server only finds it.
  const created = await new ProjectService(undefined, NO_INDEX).createProject({
    directory: folder,
    projectName: 'novel',
    title: 'The harbour',
    language: 'en-US',
    template: 'blank',
    authorProfile: AUTHOR
  })
  projectPath = created.projectPath
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const connect = (author: { name: string } & Omit<typeof AUTHOR, 'name'> = AUTHOR): ProjectTools =>
  new ProjectTools({
    projectPath,
    fileSystem: new EnclosedProjectFileSystem(),
    projects,
    history,
    citations: new CitationService(new EnclosedProjectFileSystem()),
    research,
    exports,
    lock: new ProjectLock(path.join(folder, 'locks')),
    access: async () => granted,
    author: async () => author,
    text: async () => mainProcessText('en-US'),
    announce
  })

async function call(tools: ProjectTools, name: string, args: Record<string, unknown> = {}, access: AssistantAccess = 'write'): Promise<string[]> {
  const tool = tools.list(access).find((entry) => entry.name === name)
  if (!tool) throw new Error(`Not offered: ${name}`)
  return tool.run(args)
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const answer = async (...args: Parameters<typeof call>): Promise<any> => JSON.parse((await call(...args))[0])
const refusal = async (...args: Parameters<typeof call>): Promise<string> => {
  const error = await call(...args).then(
    () => undefined,
    (reason: unknown) => reason
  )
  expect(error).toBeInstanceOf(ToolError)
  return (error as Error).message
}
const versions = async (): Promise<string[]> =>
  (await history.listTimeline({ projectPath })).snapshot.events.map(({ kind, label }) => `${kind}: ${label}`)

/** Every file of the project with the time of its last change. */
async function files(): Promise<Record<string, number>> {
  const names = await readdir(projectPath, { recursive: true })
  return Object.fromEntries(await Promise.all(names.sort().map(async (name) => [name, (await stat(path.join(projectPath, name))).mtimeMs])))
}

describe('what an assistant may do', () => {
  it('gets nothing, the reading tools or all of them, always in the same order', () => {
    const tools = connect()
    const names = (access: AssistantAccess | null): string[] => tools.list(access).map(({ name }) => name)
    expect(names(null)).toEqual([])
    expect(names('read')).toEqual([
      'list_documents',
      'read_document',
      'search_project',
      'get_page_details',
      'list_research_notes',
      'list_references',
      'list_milestones',
      'get_word_counts'
    ])
    expect(names('write')).toEqual([
      ...names('read'),
      'create_document',
      'update_document',
      'set_page_details',
      'create_milestone',
      'export_project'
    ])
    for (const { annotations } of tools.list('read')) expect(annotations.readOnlyHint).toBe(true)
    for (const { annotations } of tools.list('write')) expect(annotations.openWorldHint).toBe(false)
    // Clients ask the person before these.
    expect(tools.list('write').filter(({ annotations }) => annotations.destructiveHint).map(({ name }) => name)).toEqual(['update_document', 'set_page_details'])
  })

  it('explains arguments it cannot use', async () => {
    const tools = connect()
    expect(await refusal(tools, 'read_document')).toBe('Missing argument: document_id')
    expect(await refusal(tools, 'read_document', { document_id: 3 })).toBe('document_id must be of type string')
    expect(await refusal(tools, 'read_document', { id: 'x', document_id: 'x' })).toBe('Unknown argument: id')
    expect(await refusal(tools, 'search_project', { status: 'lost' })).toContain('status must be one of: draft')
    expect(await refusal(tools, 'search_project', { limit: 51 })).toBe('limit must be between 1 and 50')
    expect(await refusal(tools, 'search_project', { query: '...' })).toContain('no word')
    for (const day of ['May', '2026-13-45', '2026-02-30', '2026-02-3']) {
      expect(await refusal(tools, 'search_project', { updated_since: day })).toContain('YYYY-MM-DD')
    }
    expect(await refusal(tools, 'set_page_details', { document_id: 'x', summary: 'x'.repeat(2_001) })).toBe('summary must have at most 2000 characters')
    expect(await refusal(tools, 'set_page_details', { document_id: 'x', tags: Array(31).fill('sea') })).toBe('tags must have at most 30 items')
    expect(await refusal(tools, 'list_research_notes', { start_line: 2 })).toContain('note_id')
    expect(await refusal(tools, 'read_document', { document_id: '../../etc/passwd' })).toContain('no page with that id')
    expect(await refusal(tools, 'update_document', { document_id: 'x', revision: 'y', replacements: [{ find: 'a' }] })).toBe(
      'Missing argument: replacements[0].replace'
    )
  })
})

describe('reading', () => {
  it('leaves the project exactly as it was, even without the files the app would add', async () => {
    await rm(path.join(projectPath, 'history/timeline.json'), { force: true })
    const { createdNode } = await projects.addBinderNode({ projectPath, parentId: 'root', nodeType: 'document', title: 'Dawn' })
    const before = await files()
    const tools = connect()
    const list = await answer(tools, 'list_documents', {}, 'read')
    expect(list.project).toEqual({ title: 'The harbour', kind: 'blank', language: 'en-US' })
    expect(list.items.at(-1)).toMatchObject({ type: 'page', document_id: createdNode.documentId, title: 'Dawn', status: 'draft', depth: 0 })
    for (const { name } of tools.list('read')) {
      await call(tools, name, tools.list('read').find((tool) => tool.name === name)?.inputSchema.required ? { document_id: createdNode.documentId } : {}, 'read')
    }
    expect(await files()).toEqual(before)
    expect(announce).not.toHaveBeenCalled()
  })

  it('gives a long page in parts', async () => {
    const tools = connect()
    const text = Array.from({ length: 300 }, (_, index) => `${index + 1} ${'x'.repeat(1_000)}`).join('\n')
    const { document_id: id } = await answer(tools, 'create_document', { title: 'Long', text })
    const parts: string[] = []
    for (let line: number | undefined = 1; line; ) {
      const [head, part] = await call(tools, 'read_document', { document_id: id, start_line: line })
      parts.push(part)
      line = JSON.parse(head).next_start_line
    }
    expect(parts.length).toBe(4)
    expect(parts.join('\n').trimEnd()).toBe(text)
    expect(await refusal(tools, 'read_document', { document_id: id, start_line: 5_000 })).toContain('lines')
  })

  it('gives a line longer than an answer in parts, without breaking a character', async () => {
    const tools = connect()
    // An emoji across the hundred-thousandth character.
    const text = `${'x'.repeat(99_999)}🌊${'y'.repeat(150_000)}\nend`
    const { document_id: id } = await answer(tools, 'create_document', { title: 'One line', text })
    const parts: string[] = []
    let from: Record<string, unknown> | undefined = {}
    while (from) {
      const [head, part] = await call(tools, 'read_document', { document_id: id, ...from })
      expect(part.length).toBeLessThanOrEqual(100_000)
      parts.push(part)
      const { next_start_line: line, next_start_column: column } = JSON.parse(head)
      from = line && { start_line: line, ...(column ? { start_column: column } : {}) }
    }
    expect(parts[0]).toBe('x'.repeat(99_999))
    expect(parts.join('').trimEnd()).toBe(text)
  })

  it('never answers with more than fits, and says where to go on', async () => {
    const tools = connect()
    for (const title of ['One', 'Two', 'Three']) {
      await research.createResearchNote({ projectPath, title, kind: 'note', body: `${title}\n${'word '.repeat(12_000)}\nlast of ${title}` } as never)
    }
    const { total, notes } = await answer(tools, 'list_research_notes')
    expect(total).toBe(3)
    expect(notes.reduce((sum: number, note: { text: string }) => sum + note.text.length, 0)).toBeLessThanOrEqual(100_000)
    const cut = notes.find((note: { next_start_line?: number }) => note.next_start_line)
    const rest = await answer(tools, 'list_research_notes', { note_id: cut.note_id, start_line: cut.next_start_line })
    expect(rest.notes[0].text).toContain(`last of ${cut.title}`)

    const { binder } = await projects.loadDocuments(projectPath)
    const root = binder.nodes.find(({ id }) => id === binder.rootId)
    const folders = Array.from({ length: 2_000 }, (_, index) => ({ id: `folder-${index}`, type: 'folder' as const, title: `Folder ${index} ${'x'.repeat(40)}`, children: [] }))
    root?.children?.push(...folders.map(({ id }) => id))
    await writeFile(path.join(projectPath, 'binder.json'), JSON.stringify({ ...binder, nodes: [...binder.nodes, ...folders] }))
    const titles: string[] = []
    for (let start: number | undefined = 1; start; ) {
      const [text] = await call(tools, 'list_documents', { start_item: start })
      expect(text.length).toBeLessThan(101_000)
      const list = JSON.parse(text)
      titles.push(...list.items.map((item: { title: string }) => item.title))
      start = list.next_start_item
    }
    expect(new Set(titles).size).toBe(titles.length)
    expect(titles.filter((title) => title.startsWith('Folder'))).toHaveLength(2_000)
  })

  it.skipIf(process.platform === 'win32')('does not follow a link out of the project, to read or to write', async () => {
    const tools = connect()
    const secret = path.join(folder, 'diary.md')
    const { document_id: id } = await answer(tools, 'create_document', { title: 'Dawn', text: 'Mine' })
    const { documents } = await projects.loadDocuments(projectPath)
    const file = path.join(projectPath, documents.find(({ documentId }) => documentId === id)?.path ?? '')
    const page = await readFile(file, 'utf8')
    await writeFile(secret, page.replace('Mine', 'A secret'))
    await rm(file)
    await symlink(secret, file)
    const seen = JSON.stringify(await Promise.all([call(tools, 'list_documents'), call(tools, 'search_project', { query: 'secret' })]))
    expect(seen).not.toContain('A secret')
    await expect(call(tools, 'read_document', { document_id: id })).rejects.toThrow('through a link')
    await expect(call(tools, 'set_page_details', { document_id: id, summary: 'x' })).rejects.toThrow('through a link')
    // A link to nothing: writing through it would make the file.
    await rm(secret)
    await expect(call(tools, 'set_page_details', { document_id: id, summary: 'x' })).rejects.toThrow()
    await rm(path.join(projectPath, 'exports/out'), { recursive: true, force: true })
    await symlink(folder, path.join(projectPath, 'exports/out'))
    await expect(call(tools, 'export_project')).rejects.toThrow('through a link')
    expect((await readdir(folder)).sort()).toEqual(['locks', 'novel.pe'])
  })

  it('searches as the app does: words, tags, status, kind and milestones', async () => {
    const tools = connect()
    const dawn = await answer(tools, 'create_document', { title: 'Dawn', text: 'The harbour wakes.\n\nPerché così presto?' })
    await answer(tools, 'create_document', { title: 'Dusk', text: 'The harbour sleeps.' })
    await answer(tools, 'set_page_details', { document_id: dawn.document_id, tags: ['sea', 'morning'], status: 'final' })
    const titles = async (args: Record<string, unknown>): Promise<string[]> =>
      (await answer(tools, 'search_project', args)).pages.map((page: { title: string }) => page.title)
    expect(await titles({ query: 'HARB' })).toEqual(['Project sheet', 'Dawn', 'Dusk'])
    expect(await titles({ query: 'harbour perche' })).toEqual(['Dawn'])
    expect(await titles({ query: 'dusk' })).toEqual(['Dusk'])
    expect(await titles({ tag: 'sea' })).toEqual(['Dawn'])
    expect(await titles({ query: 'harbour sleeps', status: 'draft' })).toEqual(['Dusk'])
    expect(await titles({ kind: 'note', query: 'harbour' })).toEqual([])
    expect((await answer(tools, 'search_project', { query: 'perché' })).pages[0].matches).toEqual([{ line: 3, text: 'Perché così presto?' }])
    const milestone = await answer(tools, 'create_milestone', { label: 'First draft' })
    // Versions are dated to the second: move this one ahead of the pages just written.
    const timeline = path.join(projectPath, 'history/timeline.json')
    await writeFile(timeline, (await readFile(timeline, 'utf8')).replaceAll(milestone.created_at, new Date(Date.now() + 60_000).toISOString()))
    expect(await titles({ query: 'harbour', milestone_id: milestone.milestone_id })).toEqual([])
    expect(await refusal(tools, 'search_project', { milestone_id: 'none' })).toContain('list_milestones')
  })

  it('counts the words of the text and of the notes', async () => {
    const tools = connect()
    const before = await answer(tools, 'get_word_counts')
    await answer(tools, 'create_document', { title: 'Dawn', text: 'one two three' })
    await research.createResearchNote({ projectPath, title: 'Tides', body: 'four five' } as never)
    const after = await answer(tools, 'get_word_counts')
    expect(after.text - before.text).toBe(3)
    expect((await answer(tools, 'list_research_notes', { query: 'tides' })).notes).toMatchObject([{ title: 'Tides' }])
  })
})

describe('writing', () => {
  it('keeps what was there and what each change leaves in the Timeline', async () => {
    const tools = connect()
    const page = await answer(tools, 'create_document', { title: ' The  first\nday ', text: 'It was late.' })
    expect(page).toMatchObject({ title: 'The first day', status: 'draft', words: 3 })
    const changed = await answer(tools, 'update_document', {
      document_id: page.document_id,
      revision: page.revision,
      replacements: [{ find: 'late', replace: 'early' }, { find: 'early.', replace: 'early, and cold.' }]
    })
    expect((await call(tools, 'read_document', { document_id: page.document_id }))[1]).toBe('It was early, and cold.\n')
    expect(await versions()).toEqual(expect.arrayContaining(['checkpoint: AI assistant: The first day']))
    expect(announce.mock.calls).toEqual([[[page.document_id], true], [[page.document_id], true]])
    expect(changed.revision).not.toBe(page.revision)
  })

  it('keeps in the Timeline what the person wrote before each change, also between two', async () => {
    const tools = connect()
    const page = await answer(tools, 'create_document', { title: 'Dawn', text: 'First words.' })
    const write = (body: string): Promise<unknown> =>
      projects.saveDocument({ projectPath, documentId: page.document_id, title: 'Dawn', body, authorProfile: AUTHOR, saveMode: 'autosave' })
    await write('The words of the person.')
    const [head] = await call(tools, 'read_document', { document_id: page.document_id })
    await call(tools, 'update_document', { document_id: page.document_id, revision: JSON.parse(head).revision, text: 'Other words.' })
    // Nothing of the person is in between: no version to add.
    await call(tools, 'set_page_details', { document_id: page.document_id, status: 'final' })

    const events = (await history.listTimeline({ projectPath })).snapshot.events.filter(({ kind }) => kind === 'checkpoint')
    expect(events.map(({ label }) => label).slice(-4)).toEqual([
      'AI assistant: Dawn',
      'Before the AI assistant’s changes',
      'AI assistant: Dawn',
      'AI assistant: Dawn'
    ])
    const file = (await projects.loadDocuments(projectPath)).documents.find(({ documentId }) => documentId === page.document_id)?.path ?? ''
    const before = await history.readHistoricalDocument({ projectPath, relativePath: file, sourceTimelineEventId: events[events.length - 3].timelineEventId })
    expect(before).toContain('The words of the person.')
  })

  it('writes for the author of the project when the person has not given a name yet', async () => {
    const tools = connect({ ...AUTHOR, name: ' ' })
    await answer(tools, 'create_document', { title: 'Boats', text: 'One\n\nTwo' })
    const { project } = await new ProjectService(undefined, NO_INDEX).openProject({ projectPath })
    expect(project.authors?.map(({ name }) => name)).toEqual(['Ada'])
  })

  it('writes nothing over a page that changed meanwhile', async () => {
    const tools = connect()
    const page = await answer(tools, 'create_document', { title: 'Dawn', text: 'Mine' })
    await projects.saveDocument({ projectPath, documentId: page.document_id, title: 'Dawn', body: 'Mine, corrected', authorProfile: AUTHOR, saveMode: 'autosave' })
    expect(await refusal(tools, 'update_document', { document_id: page.document_id, revision: page.revision, text: 'Hers' })).toContain('changed since you read it')
    expect((await call(tools, 'read_document', { document_id: page.document_id }))[1]).toBe('Mine, corrected\n')
  })

  it('refuses a change that is not clear, whole', async () => {
    const tools = connect()
    const page = await answer(tools, 'create_document', { title: 'Dawn', text: 'one two one' })
    const change = (args: Record<string, unknown>): Promise<string> =>
      refusal(tools, 'update_document', { document_id: page.document_id, revision: page.revision, ...args })
    expect(await change({ replacements: [{ find: 'two', replace: '2' }, { find: 'one', replace: '1' }] })).toContain('more than once')
    expect(await change({ replacements: [{ find: 'three', replace: '3' }] })).toContain('is not in the page')
    expect(await change({ text: 'a', replacements: [] })).toContain('not both')
    expect(await change({})).toContain('Nothing to change')
    expect(await change({ title: ' \n ' })).toBe('The title is empty.')
    expect((await call(tools, 'read_document', { document_id: page.document_id }))[1]).toBe('one two one\n')
    expect(await refusal(tools, 'create_document', { title: 'x', folder_id: 'nowhere' })).toContain('folder_id')
  })

  it('cannot break the data of a page through its title, tags or summary', async () => {
    const tools = connect()
    const page = await answer(tools, 'create_document', { title: 'A\n---\nstatus: final', text: 'Text' })
    await answer(tools, 'set_page_details', { document_id: page.document_id, summary: 'x\n---\nid: other', tags: ['a\nid: b', '---'] })
    const details = await answer(tools, 'get_page_details', { document_id: page.document_id })
    expect(details).toMatchObject({ document_id: page.document_id, status: 'draft' })
    expect((await call(tools, 'read_document', { document_id: page.document_id }))[1]).toBe('Text\n')
  })

  it('marks the project with a milestone', async () => {
    const tools = connect()
    const milestone = await answer(tools, 'create_milestone', { label: 'First draft' })
    expect((await answer(tools, 'list_milestones'))[0]).toEqual(milestone)
  })

  it('exports with a profile of the project, never over another file', async () => {
    const tools = connect()
    await answer(tools, 'create_document', { title: 'Dawn', text: 'The harbour wakes.' })
    const { profiles } = await exports.listProfiles({ projectPath })
    const plain = profiles.find((profile) => profile.format === 'txt')?.id
    const first = await answer(tools, 'export_project', { profile_id: plain })
    const second = await answer(tools, 'export_project', { profile_id: plain })
    expect(first.file).toMatch(/^exports\/out\/the-harbour-.*\.txt$/)
    expect(second.file).toBe(first.file.replace('.txt', '-2.txt'))
    expect(await readFile(path.join(projectPath, first.file), 'utf8')).toContain('The harbour wakes.')
    expect(await refusal(tools, 'export_project', { profile_id: 'none' })).toContain('The profiles of this project are')
    expect(await refusal(tools, 'export_project', { profile_id: plain, document_id: 'none' })).toContain('no page with that id')
  })

  it('leaves no file behind when an export fails or is cancelled', async () => {
    const tools = connect()
    const out = path.join(projectPath, 'exports/out')
    const before = await readdir(out)
    vi.spyOn(exports, 'exportDocument').mockResolvedValueOnce({ success: false, log: ['no'] })
    expect(await refusal(tools, 'export_project')).toBe('The export failed: no')
    const request = new AbortController()
    vi.spyOn(exports, 'exportDocument').mockImplementationOnce(async (_request, signal) => {
      request.abort()
      expect(signal?.aborted).toBe(true)
      return { success: false, log: ['stopped'] }
    })
    const tool = tools.list('write').find(({ name }) => name === 'export_project')
    await expect(tool?.run({}, request.signal)).rejects.toThrow('aborted')
    expect(await readdir(out)).toEqual(before)
  })

  it('writes nothing once the person took the permission back, even for a request that was waiting', async () => {
    const tools = connect()
    const waiting = new ProjectLock(path.join(folder, 'locks')).run(projectPath, async () => {
      const request = refusal(tools, 'create_document', { title: 'Late' })
      await new Promise((resolve) => setTimeout(resolve, 60))
      granted = 'read'
      return { request }
    })
    expect(await (await waiting).request).toBe('The person turned this off in Pecie.')
    expect(await refusal(tools, 'export_project')).toBe('The person turned this off in Pecie.')
    const { items } = await answer(tools, 'list_documents')
    expect(items.map(({ title }: { title: string }) => title)).not.toContain('Late')
  })

  it('tells the app of a change whose version could not be recorded, and the assistant that it is there', async () => {
    const tools = connect()
    vi.spyOn(history, 'createCheckpoint').mockRejectedValue(new Error('EACCES: /home/ada/novel.pe/history'))
    vi.spyOn(history, 'hasUnrecordedChanges').mockResolvedValue(false)
    expect(await refusal(tools, 'create_document', { title: 'Dawn' })).toContain('The page was changed')
    expect(announce).toHaveBeenCalledTimes(1)
  })

  it('tells the app whether the text of a page changed', async () => {
    const tools = connect()
    const page = await answer(tools, 'create_document', { title: 'Dawn', text: 'First words.' })
    announce.mockClear()
    await call(tools, 'set_page_details', { document_id: page.document_id, status: 'final' })
    const rewrite = async (text: string): Promise<void> => {
      const [head] = await call(tools, 'read_document', { document_id: page.document_id })
      await call(tools, 'update_document', { document_id: page.document_id, revision: JSON.parse(head).revision, text })
    }
    await rewrite('First words.')
    await rewrite('Other words.')
    await call(tools, 'create_milestone', { label: 'First draft' })
    expect(announce.mock.calls).toEqual([[[page.document_id], false], [[page.document_id], false], [[page.document_id], true], [[], false]])
  })

  it('gives the reason of a failed export without the folders of the computer', async () => {
    const tools = connect()
    const reason = async (...log: string[]): Promise<string> => {
      vi.spyOn(exports, 'exportDocument').mockResolvedValueOnce({ success: false, log })
      return refusal(tools, 'export_project')
    }
    expect(await reason(`Command failed: /opt/pecie/pandoc ${tmpdir()}/pecie-export-1/export.md --template "/home/Ada Byron/mine.tex"\nError at "${tmpdir()}/pecie-export-1/mine.tex" (line 3): unexpected end`)).toBe(
      'The export failed: Error at "pecie-export-1/mine.tex" (line 3): unexpected end'
    )
    expect(await reason(`${projectPath}/exports/mine.tex: no; /usr/share/x/a.sty and C:\\Users\\ada\\b.cls, see https://pandoc.org/a/b or docs/a/c.md`)).toBe(
      'The export failed: exports/mine.tex: no; a.sty and b.cls, see https://pandoc.org/a/b or docs/a/c.md'
    )
    expect(await reason('Cannot fetch file:///home/ada/My%20Novels/novel.pe/a%20b.css and "file:///C:/Users/ada/c.css"')).toBe(
      'The export failed: Cannot fetch a%20b.css and "c.css"'
    )
    expect(await reason('Command failed: /opt/pecie/pandoc /home/ada/export.md')).toBe('The export failed: nothing more is known.')
  })

  it('writes nothing for a request cancelled while it waits for its turn', async () => {
    const tools = connect()
    const request = new AbortController()
    const create = tools.list('write').find(({ name }) => name === 'create_document')
    const first = create?.run({ title: 'First' })
    const second = create?.run({ title: 'Second' }, request.signal)
    request.abort()
    await first
    await expect(second).rejects.toThrow('aborted')
    const { items } = await answer(tools, 'list_documents')
    expect(items.map(({ title }: { title: string }) => title)).not.toContain('Second')
  })
})
