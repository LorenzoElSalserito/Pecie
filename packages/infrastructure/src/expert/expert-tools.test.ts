import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { ProjectFileSystem } from '../fs/project-file-system'
import { GitAdapter } from '../history/git-adapter'
import { HistoryService } from '../history/history-service'
import { AppLoggerService } from '../logging/app-logger-service'
import { ProjectService } from '../project/project-service'
import { ExpertToolsService } from './expert-tools'

const noopIndexAdapter = {
  initialize: () => undefined,
  upsert: () => undefined,
  upsertAttachment: () => undefined,
  removeAttachment: () => undefined,
  remove: () => undefined,
  search: () => ({ nodes: [], content: [], attachments: [] })
}

const authorProfile = { name: 'Fixture Author', role: 'writer' as const, preferredLanguage: 'en-US' as const }

describe('ExpertToolsService', () => {
  const cleanupPaths: string[] = []

  afterEach(async () => {
    await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { recursive: true, force: true })))
  })

  async function setup() {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-expert-'))
    cleanupPaths.push(root)
    const fileSystem = new ProjectFileSystem()
    const logger = new AppLoggerService(path.join(root, 'user-data'))
    const historyService = new HistoryService(fileSystem, new GitAdapter(), logger)
    const projectService = new ProjectService(fileSystem, noopIndexAdapter, logger, historyService)
    const created = await projectService.createProject({
      directory: path.join(root, 'workspace'),
      projectName: 'expert',
      title: 'Expert Story',
      language: 'en-US',
      template: 'blank',
      authorProfile
    })
    const pagePath = path.join(created.projectPath, 'docs/chapters/documento-iniziale.md')
    return { root, logger, historyService, expert: new ExpertToolsService(historyService), projectPath: created.projectPath, pagePath }
  }

  it('shows the linear history with refs, and creates explicit tags with safe names only', async () => {
    const { historyService, expert, projectPath, pagePath } = await setup()
    await writeFile(pagePath, `${await readFile(pagePath, 'utf8')}\nFirst version.\n`, 'utf8')
    await historyService.createCheckpoint({ projectPath, reason: 'manual-action', label: 'First version', authorProfile })

    const history = await expert.history({ projectPath })
    expect(history.commits[0]).toMatchObject({ kind: 'checkpoint', label: 'First version', authorName: 'Fixture Author' })
    expect(history.commits[0].refs).toEqual([history.branch])
    expect(history.commits.at(-1)?.kind).toBe('bootstrap')

    const tagged = await expert.createTag({ projectPath, name: 'draft-1', commitHash: history.commits[0].hash })
    expect(tagged.tags).toEqual([{ name: 'draft-1', hash: history.commits[0].hash }])
    expect(tagged.commits[0].refs).toContain('draft-1')
    await expect(expert.createTag({ projectPath, name: 'draft-1', commitHash: history.commits[0].hash })).rejects.toThrow('tag-exists')
    await expect(expert.createTag({ projectPath, name: 'bad name', commitHash: history.commits[0].hash })).rejects.toThrow('tag-invalid')
    await expect(expert.createTag({ projectPath, name: 'x..y', commitHash: history.commits[0].hash })).rejects.toThrow('tag-invalid')
    await expect(expert.createTag({ projectPath, name: 'ok', commitHash: '0'.repeat(40) })).rejects.toThrow('not in this project')
  })

  it('previews and runs a guided reset that keeps unsaved work and every commit', async () => {
    const { historyService, expert, projectPath, pagePath } = await setup()
    const original = await readFile(pagePath, 'utf8')
    await writeFile(pagePath, `${original}\nKept version.\n`, 'utf8')
    await historyService.createCheckpoint({ projectPath, reason: 'manual-action', label: 'Kept version', authorProfile })
    const target = (await expert.history({ projectPath })).commits[0].hash
    await writeFile(pagePath, `${original}\nLater version.\n`, 'utf8')
    await historyService.createCheckpoint({ projectPath, reason: 'manual-action', label: 'Later version', authorProfile })
    await writeFile(pagePath, `${original}\nUnsaved work.\n`, 'utf8')
    const extra = path.join(projectPath, 'docs/chapters/extra.md')
    await writeFile(extra, 'Extra page.\n', 'utf8')
    await historyService.createCheckpoint({ projectPath, reason: 'manual-action', label: 'Extra', authorProfile })
    await writeFile(pagePath, `${original}\nUnsaved work.\n`, 'utf8')

    // Saves within the same second still come back newest first.
    expect((await expert.history({ projectPath })).commits.slice(0, 3).map((commit) => commit.label)).toEqual(['Extra', 'Later version', 'Kept version'])

    const preview = await expert.resetPreview({ projectPath, commitHash: target })
    expect(preview.changes).toEqual(expect.arrayContaining([{ path: 'docs/chapters/extra.md', change: 'deleted' }]))
    expect(preview.changes.some((change) => change.path === 'docs/chapters/documento-iniziale.md')).toBe(true)

    await expect(expert.reset({ projectPath, commitHash: target, confirmation: 'wrong', authorProfile })).rejects.toThrow('confirmation')
    const before = (await expert.history({ projectPath })).commits.length

    const result = await expert.reset({ projectPath, commitHash: target, confirmation: 'Expert Story', authorProfile })

    expect(await readFile(pagePath, 'utf8')).toContain('Kept version.')
    expect(await readFile(pagePath, 'utf8')).not.toContain('Later version.')
    await expect(readFile(extra, 'utf8')).rejects.toThrow()
    const after = await expert.history({ projectPath })
    // Nothing is erased: the reset only adds commits.
    expect(after.commits.length).toBeGreaterThan(before)
    expect(after.commits[0].kind).toBe('restore')
    expect(result.restoredPaths).toBeGreaterThan(0)
    // Five git checkpoints and a reset: on a loaded machine this exceeds the default 5 s.
  }, 20_000)

  it('reads the newest structured log entries first', async () => {
    const { logger } = await setup()
    await logger.log({ level: 'info', category: 'project', event: 'first', message: 'First entry.' })
    await logger.log({ level: 'warn', category: 'project', event: 'second', message: 'Second entry.' })
    const entries = await logger.readRecentEntries(10)
    expect(entries.slice(0, 2).map((entry) => entry.event)).toEqual(['second', 'first'])
  })
})
