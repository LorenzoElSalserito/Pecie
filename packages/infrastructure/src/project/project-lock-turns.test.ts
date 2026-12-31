import { mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { CitationService } from '../citations/citation-service'
import { HistoryService } from '../history/history-service'
import { ResearchService } from '../research/research-service'
import { CITATION_TURNS, HISTORY_TURNS, PROJECT_TURNS, ProjectLock, RESEARCH_TURNS } from './project-lock'
import { NO_INDEX, ProjectService } from './project-service'

// The first lookup of a project answers after the second one: the disk may do so.
let lookups: number[] = []
vi.mock('node:fs/promises', async (original) => {
  const real = await original<typeof import('node:fs/promises')>()
  const realpath = async (file: string): Promise<string> => {
    await new Promise((resolve) => setTimeout(resolve, lookups.shift() ?? 0))
    return real.realpath(file)
  }
  return { ...real, realpath, default: { ...real, realpath } }
})

const AUTHOR = { authorId: 'me', name: 'Ada', role: 'writer', preferredLanguage: 'en-US' } as const

let folder: string
beforeEach(async () => {
  lookups = []
  folder = await mkdtemp(path.join(tmpdir(), 'pecie-turns-'))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

it('keeps the order of the calls when the disk answers the second one first', async () => {
  const lock = new ProjectLock(path.join(folder, 'locks'))
  const order: string[] = []
  lookups = [40, 0]
  await Promise.all(['first', 'second'].map((name) => lock.run(folder, async () => void order.push(name))))
  expect(order).toEqual(['first', 'second'])
})

it('makes every service of the app wait while an assistant writes', async () => {
  const locks = path.join(folder, 'locks')
  const lock = new ProjectLock(locks)
  const history = lock.guard(new HistoryService(), HISTORY_TURNS)
  const projects = lock.guard(new ProjectService(undefined, NO_INDEX, undefined, history), PROJECT_TURNS)
  const citations = lock.guard(new CitationService(), CITATION_TURNS)
  const research = lock.guard(new ResearchService(), RESEARCH_TURNS)
  const { projectPath } = await projects.createProject({
    directory: folder, projectName: 'novel', title: 'Novel', language: 'en-US', template: 'blank', authorProfile: AUTHOR
  })
  const picture = path.join(folder, 'boat.png')
  await writeFile(picture, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'))
  const { binder } = await projects.loadDocuments(projectPath)
  const documentId = binder.nodes.find((node) => node.documentId)?.documentId ?? ''
  const { snapshot } = await history.listTimeline({ projectPath, includeBootstrap: true })
  const [{ timelineEventId: sourceTimelineEventId }] = snapshot.events

  const files = async (): Promise<Record<string, number>> => {
    const names = (await readdir(projectPath, { recursive: true })).sort()
    return Object.fromEntries(await Promise.all(names.map(async (name) => [name, (await stat(path.join(projectPath, name))).mtimeMs])))
  }
  const calls: Record<string, () => Promise<unknown>> = {
    image: () => projects.importImageAsset({ projectPath, documentId, sourceFilePath: picture } as never),
    comparison: () => projects.diffDocument({ projectPath, documentId, sourceTimelineEventId } as never),
    preview: () => history.previewRestoreDocument({ projectPath, documentId, sourceTimelineEventId } as never),
    citations: () => citations.setDefaultProfile({ projectPath, profileId: 'none' } as never),
    note: () => research.createResearchNote({ projectPath, title: 'Tides', body: '' } as never)
  }

  const settled: string[] = []
  let running: Promise<unknown>[] = []
  await new ProjectLock(locks).run(projectPath, async () => {
    const before = await files()
    running = Object.entries(calls).map(([name, run]) => run().catch(() => undefined).then(() => settled.push(name)))
    await new Promise((resolve) => setTimeout(resolve, 250))
    expect(settled).toEqual([])
    expect(await files()).toEqual(before)
  })
  await Promise.all(running)
  expect(settled.sort()).toEqual(Object.keys(calls).sort())
})
