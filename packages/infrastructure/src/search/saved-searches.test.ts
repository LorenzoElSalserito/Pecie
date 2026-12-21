import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { SavedSearchService } from './saved-searches'

describe('SavedSearchService', () => {
  const cleanupPaths: string[] = []

  afterEach(async () => {
    await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { recursive: true, force: true })))
  })

  async function projectFolder(): Promise<string> {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-saved-search-'))
    cleanupPaths.push(root)
    const projectPath = path.join(root, 'story.pe')
    await mkdir(projectPath)
    return projectPath
  }

  it('saves searches in the project, replaces one saved under the same name and deletes them', async () => {
    const projectPath = await projectFolder()
    const service = new SavedSearchService()
    expect((await service.list({ projectPath })).searches).toEqual([])

    const first = await service.save({
      projectPath,
      label: 'To review',
      conditions: [
        { field: 'status', op: 'eq', value: 'needs-review' },
        { field: 'nodeType', op: 'eq', value: 'manuscript' }
      ]
    })
    expect(first.saved.query).toEqual({
      type: 'and',
      conditions: [
        { field: 'status', op: 'eq', value: 'needs-review' },
        { field: 'nodeType', op: 'eq', value: 'manuscript' }
      ]
    })
    const replaced = await service.save({ projectPath, label: 'To review', conditions: [{ field: 'tag', op: 'eq', value: 'harbour' }] })
    expect(replaced.searches).toHaveLength(1)
    expect(replaced.searches[0].query.conditions).toEqual([{ field: 'tag', op: 'eq', value: 'harbour' }])

    const stored = JSON.parse(await readFile(path.join(projectPath, 'saved-searches.json'), 'utf8')) as { version: number; searches: unknown[] }
    expect(stored.version).toBe(1)
    expect(stored.searches).toHaveLength(1)

    expect((await service.delete({ projectPath, id: replaced.saved.id })).searches).toEqual([])
  })

  it('refuses an empty search and skips malformed entries written by hand', async () => {
    const projectPath = await projectFolder()
    const service = new SavedSearchService()
    await expect(service.save({ projectPath, label: '  ', conditions: [{ field: 'text', op: 'contains', value: 'sea' }] })).rejects.toThrow()
    await expect(service.save({ projectPath, label: 'Wrong op', conditions: [{ field: 'text', op: 'eq', value: 'sea' }] })).rejects.toThrow()

    await writeFile(
      path.join(projectPath, 'saved-searches.json'),
      JSON.stringify({
        version: 1,
        searches: [
          { id: 'ok', label: 'Sea', query: { type: 'and', conditions: [{ field: 'text', op: 'contains', value: 'sea' }] } },
          { id: 'bad', label: 'Broken', query: { conditions: 'nope' } },
          'garbage'
        ]
      }),
      'utf8'
    )
    expect((await service.list({ projectPath })).searches.map((search) => search.id)).toEqual(['ok'])
  })
})
