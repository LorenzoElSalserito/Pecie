import { describe, expect, it } from 'vitest'

import { computeBacklinks, extractDocumentOutline, wikiLinkTargets } from './utils'

describe('extractDocumentOutline', () => {
  it('lists ATX headings with their line, level and plain text', () => {
    const markdown = ['# Field notes', '', 'Body text', '## Method *and* `tools` ##', '###### Deep'].join('\n')
    expect(extractDocumentOutline(markdown)).toEqual([
      { level: 1, text: 'Field notes', line: 1 },
      { level: 2, text: 'Method and tools', line: 4 },
      { level: 6, text: 'Deep', line: 5 }
    ])
  })

  it('ignores hashes inside fenced code, tags without a space and empty headings', () => {
    const markdown = ['```bash', '# not a heading', '```', '#hashtag', '#   ', '~~~', '## still code', '~~~', '## Real'].join('\n')
    expect(extractDocumentOutline(markdown)).toEqual([{ level: 2, text: 'Real', line: 9 }])
  })
})

describe('computeBacklinks', () => {
  const pages = [
    { nodeId: 'n1', documentId: 'd1', title: 'Harbour', body: 'See [[Lighthouse]] and [[lighthouse|the beam]].' },
    { nodeId: 'n2', documentId: 'd2', title: 'Lighthouse', body: 'Links to [[Lighthouse]] itself.' },
    { nodeId: 'n3', documentId: 'd3', title: 'Tides', body: 'No links, only [single] brackets and [[Harbour]].' }
  ]

  it('finds pages that link with [[Title]], ignoring case, aliases and the page itself', () => {
    expect(computeBacklinks({ documentId: 'd2', title: 'Lighthouse' }, pages, [], []).pages).toEqual([{ nodeId: 'n1', title: 'Harbour' }])
    expect(wikiLinkTargets(pages[0].body)).toEqual(new Set(['lighthouse']))
  })

  it('lists research notes linked to the page, skipping notes that no longer exist', () => {
    const links = [
      { sourceType: 'note', sourceId: 'note-1', targetType: 'binder-document', targetId: 'd2', relation: 'supports' },
      { sourceType: 'note', sourceId: 'gone', targetType: 'binder-document', targetId: 'd2', relation: 'expands' },
      { sourceType: 'note', sourceId: 'note-1', targetType: 'pdf', targetId: 'd2', relation: 'supports' }
    ]
    expect(computeBacklinks({ documentId: 'd2', title: 'Lighthouse' }, pages, links, [{ id: 'note-1', title: 'Beam angles' }]).notes).toEqual([
      { noteId: 'note-1', title: 'Beam angles', relation: 'supports' }
    ])
  })
})
