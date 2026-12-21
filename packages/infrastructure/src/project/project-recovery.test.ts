import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { ProjectService } from './project-service'
import { inspectProjectHealth, recoverProject } from './project-recovery'

const noopIndexAdapter = {
  initialize: () => undefined,
  upsert: () => undefined,
  upsertAttachment: () => undefined,
  removeAttachment: () => undefined,
  remove: () => undefined,
  search: () => ({ nodes: [], content: [], attachments: [] })
}

const authorProfile = { name: 'Fixture Author', role: 'writer' as const, preferredLanguage: 'en-US' as const }

const labels = {
  folderTitle: 'Recovered texts',
  reportTitle: 'Recovery report',
  reportIntro: 'Rebuilt from a damaged folder.',
  problemsHeading: 'What was wrong',
  problems: {
    'manifest-missing': 'The manifest is missing.',
    'manifest-invalid': 'The manifest is unreadable.',
    'project-missing': 'The project file is missing.',
    'project-invalid': 'The project file is unreadable.',
    'binder-missing': 'The structure is missing.',
    'binder-invalid': 'The structure is unreadable.'
  },
  recoveredHeading: 'Recovered',
  skippedHeading: 'Skipped',
  skippedTooLarge: 'too large',
  skippedUnreadable: 'unreadable',
  none: 'None'
}

describe('project recovery', () => {
  const cleanupPaths: string[] = []

  afterEach(async () => {
    await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { recursive: true, force: true })))
  })

  it('reports a healthy project, a missing folder and a damaged one with its recoverable files', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-recovery-'))
    cleanupPaths.push(root)
    const service = new ProjectService(undefined, noopIndexAdapter)
    const healthy = await service.createProject({
      directory: root,
      projectName: 'healthy',
      title: 'Healthy',
      language: 'en-US',
      template: 'blank',
      authorProfile
    })

    expect(await inspectProjectHealth(healthy.projectPath)).toEqual({ status: 'healthy', problems: [], recoverableFiles: 0 })
    expect((await inspectProjectHealth(path.join(root, 'nowhere.pe'))).status).toBe('missing')

    await rm(path.join(healthy.projectPath, 'manifest.json'))
    await writeFile(path.join(healthy.projectPath, 'binder.json'), '{ broken', 'utf8')
    const damaged = await inspectProjectHealth(healthy.projectPath)
    expect(damaged.status).toBe('damaged')
    expect(damaged.problems).toEqual(['manifest-missing', 'binder-invalid'])
    expect(damaged.recoverableFiles).toBeGreaterThan(0)
  })

  it('rebuilds the texts of docs/ and research/ as a new project, with a report, and leaves the damaged folder untouched', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-recovery-'))
    cleanupPaths.push(root)
    const damagedPath = path.join(root, 'novel.pe')
    await mkdir(path.join(damagedPath, 'docs', 'chapters'), { recursive: true })
    await mkdir(path.join(damagedPath, 'research', 'notes'), { recursive: true })
    await writeFile(path.join(damagedPath, 'docs', 'chapters', 'one.md'), '---\ntitle: The Harbour\n---\nShips at dawn.\n', 'utf8')
    await writeFile(path.join(damagedPath, 'docs', 'chapters', 'two.md'), '# The Lighthouse\n\nA beam over the water.\n', 'utf8')
    await writeFile(path.join(damagedPath, 'research', 'notes', 'tides.txt'), 'High tide at six.\n', 'utf8')
    await writeFile(path.join(damagedPath, 'research', 'notes', 'photo.png'), 'not text', 'utf8')
    const before = await stat(damagedPath)

    const service = new ProjectService(undefined, noopIndexAdapter)
    const response = await recoverProject(service, { projectPath: damagedPath, language: 'en-US', authorProfile, labels })

    expect(response.projectPath).toBe(path.join(root, 'novel-recovered.pe'))
    expect(response.recoveredFiles).toEqual(['docs/chapters/one.md', 'docs/chapters/two.md', 'research/notes/tides.txt'])
    expect(response.skippedFiles).toEqual([])

    const opened = await service.openProject({ projectPath: response.projectPath })
    const folder = opened.binder.nodes.find((node) => node.title === 'Recovered texts')
    const root_ = opened.binder.nodes.find((node) => node.id === opened.binder.rootId)
    expect(root_?.children).toEqual([folder?.id])
    const pages = (folder?.children ?? []).map((id) => opened.binder.nodes.find((node) => node.id === id))
    expect(pages.map((page) => page?.title)).toEqual(['Recovery report', 'The Harbour', 'The Lighthouse', 'tides'])
    expect(new Set(pages.map((page) => page?.id)).size).toBe(pages.length)

    const harbour = await service.loadDocument({ projectPath: response.projectPath, documentId: pages[1]?.documentId ?? '' })
    expect(harbour.document.body).toContain('Ships at dawn.')
    const report = await service.loadDocument({ projectPath: response.projectPath, documentId: pages[0]?.documentId ?? '' })
    expect(report.document.body).toContain('The manifest is missing.')
    expect(report.document.body).toContain('`docs/chapters/two.md` → The Lighthouse')

    // The damaged folder was only read.
    expect(await readFile(path.join(damagedPath, 'docs', 'chapters', 'one.md'), 'utf8')).toContain('title: The Harbour')
    expect((await stat(damagedPath)).mtimeMs).toBe(before.mtimeMs)

    // A second recovery never overwrites the first.
    const again = await recoverProject(service, { projectPath: damagedPath, language: 'en-US', authorProfile, labels })
    expect(again.projectPath).toBe(path.join(root, 'novel-recovered-2.pe'))
  }, 20_000)
})
