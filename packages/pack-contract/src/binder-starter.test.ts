import { describe, expect, it } from 'vitest'

import { validateBinderStarter, type BinderStarterNode } from './binder-starter'
import { buildPackArchive } from './build'
import { inspectPackArchive } from './inspect'

const page: BinderStarterNode = { type: 'document', title: 'Opening', body: '# {title}\n' }
const starter = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  format: 'pecie-binder-starter',
  formatVersion: 1,
  id: 'newsletter',
  language: 'en-US',
  name: 'Newsletter',
  documentKind: 'journal',
  nodes: [page],
  ...extra
})
const problems = (extra: Record<string, unknown>): string[] =>
  validateBinderStarter(starter(extra)).map(({ code, path }) => `${code} ${path}`)

describe('validateBinderStarter', () => {
  it('accepts folders, pages and optional fields', () => {
    expect(
      problems({
        description: 'A monthly issue.',
        exportProfile: 'newsletter-pdf',
        nodes: [
          page,
          { type: 'folder', title: 'Stories', children: [{ type: 'document', title: 'First' }] },
          { type: 'folder', title: 'Empty' },
          { type: 'document', title: 'Checklist', includeInExport: false }
        ]
      })
    ).toEqual([])
  })

  it('says what is wrong and where', () => {
    expect(validateBinderStarter([])).toEqual([{ code: 'not-an-object', path: '' }])
    expect(problems({ format: 'other', formatVersion: 2 })).toEqual([
      'wrong-format /format',
      'unsupported-format-version /formatVersion'
    ])
    expect(problems({ id: 'News Letter', language: 'xx-XX', name: ' x', documentKind: 'blank' })).toEqual([
      'invalid-id /id',
      'unknown-value /language',
      'unknown-value /name',
      'unknown-value /documentKind'
    ])
    expect(
      problems({
        nodes: [
          { type: 'folder', title: 'A', body: 'x', children: [{ type: 'page', title: 'B\nC' }] },
          { type: 'document', title: '', children: [] }
        ]
      })
    ).toEqual([
      'unknown-value /nodes/0/body',
      'unknown-value /nodes/0/children/0/type',
      'unknown-value /nodes/0/children/0/title',
      'wrong-type /nodes/1/title',
      'unknown-value /nodes/1/children'
    ])
  })

  it('needs a page, and keeps to the limits', () => {
    expect(problems({ nodes: [] })).toEqual(['missing-field /nodes'])
    expect(problems({ nodes: [{ type: 'folder', title: 'Only' }] })).toEqual(['missing-field /nodes'])
    expect(problems({ nodes: Array.from({ length: 200 }, () => page) })).toEqual([])
    expect(problems({ nodes: Array.from({ length: 201 }, () => page) })).toEqual(['unknown-value /nodes'])
    const nested = (levels: number): BinderStarterNode =>
      levels === 1 ? page : { type: 'folder', title: 'Level', children: [nested(levels - 1)] }
    expect(problems({ nodes: [nested(6)] })).toEqual([])
    expect(problems({ nodes: [nested(7), page] })[0]).toMatch(/^unknown-value \/nodes\/0(\/children\/0){5}\/children$/)
  })
})

describe('structures inside a pack', () => {
  async function inspect(files: Record<string, unknown>): Promise<string[]> {
    const { archive } = await buildPackArchive(
      {
        format: 'pecie-template-pack',
        formatVersion: 1,
        id: 'org.example.press',
        version: '1.0.0',
        title: 'Press',
        publisher: { name: 'Example' },
        license: 'MIT',
        compatibility: { pecie: '>=0.2.0' }
      },
      new Map(
        Object.entries(files).map(([path, value]) => [
          path,
          {
            kind: path.startsWith('profiles/') ? ('export-profile' as const) : ('binder-starter' as const),
            bytes: new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value))
          }
        ])
      )
    )
    const inspection = await inspectPackArchive(archive)
    return inspection.ok ? [] : inspection.issues.map(({ code, path }) => `${code} ${path}`)
  }

  it('accepts translations, and two structures for the same kind of document', async () => {
    expect(
      await inspect({
        'profiles/news.json': { id: 'news-pdf' },
        'structures/news.en.json': starter({ exportProfile: 'news-pdf' }),
        'structures/news.it.json': starter({ language: 'it-IT', name: 'Bollettino' }),
        'structures/supplement.json': starter({ id: 'supplement', name: 'Supplement' })
      })
    ).toEqual([])
  })

  it('refuses the pack when a file is not valid, or two files do not agree', async () => {
    expect(await inspect({ 'structures/a.json': '{' })).toEqual(['invalid-json structures/a.json'])
    expect(await inspect({ 'structures/a.json': starter({ nodes: [{ type: 'document' }] }) })).toEqual([
      'missing-field structures/a.json#/nodes/0/title'
    ])
    expect(
      await inspect({
        'structures/a.json': starter(),
        'structures/b.json': starter({ exportProfile: 'missing-pdf' }),
        'structures/c.json': starter({ language: 'it-IT', documentKind: 'book' })
      })
    ).toEqual([
      'duplicate-id structures/b.json#/id',
      'unknown-reference structures/b.json#/exportProfile',
      'unknown-value structures/c.json#/documentKind'
    ])
  })
})
