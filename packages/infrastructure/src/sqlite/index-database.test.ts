import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { initializeDerivedIndexDatabase, searchDerivedIndex, toFtsQuery, upsertDerivedIndexAttachment, upsertDerivedIndexDocuments } from './index-database'

describe('derived search index queries', () => {
  const cleanupPaths: string[] = []

  afterEach(async () => {
    await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { recursive: true, force: true })))
  })

  it('quotes every word, so dashes and FTS keywords are searched as text', () => {
    expect(toFtsQuery('tide-tables')).toBe('"tide-tables"*')
    expect(toFtsQuery('  harbour NOT "dawn"  ')).toBe('"harbour"* "NOT"* "dawn"*')
    expect(toFtsQuery('- * ()')).toBe('')
  })

  it('finds files by a dashed name and by their text without failing the search', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-search-query-'))
    cleanupPaths.push(root)
    const databasePath = path.join(root, 'cache', 'index.sqlite')
    await mkdir(path.dirname(databasePath), { recursive: true })
    initializeDerivedIndexDatabase(databasePath)
    upsertDerivedIndexDocuments(databasePath, [
      { nodeId: 'node-1', documentId: 'doc-1', path: 'docs/chapters/a.md', title: 'Harbour', body: 'The boats came home NOT at dawn.', updatedAt: '2026-12-19T10:00:00.000Z' }
    ] as Parameters<typeof upsertDerivedIndexDocuments>[1])
    upsertDerivedIndexAttachment(databasePath, {
      relativePath: 'assets/attachments/tide-tables.txt',
      absolutePath: path.join(root, 'tide-tables.txt'),
      name: 'tide-tables.txt',
      extension: 'txt',
      content: 'The spring tide ledger lists every crossing.',
      updatedAt: '2026-12-19T10:00:00.000Z'
    })

    expect(searchDerivedIndex(databasePath, 'tide-tables', 10).attachments.map((entry) => entry.name)).toEqual(['tide-tables.txt'])
    expect(searchDerivedIndex(databasePath, 'ledger', 10).attachments.map((entry) => entry.name)).toEqual(['tide-tables.txt'])
    expect(searchDerivedIndex(databasePath, 'NOT', 10).content.map((entry) => entry.documentId)).toEqual(['doc-1'])
  })
})
