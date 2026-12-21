import { describe, expect, it } from 'vitest'

import { documentMatchesFilters, EMPTY_FILTERS, fromConditions, snippetParts, toConditions } from './search-filters'

const page = { path: 'docs/chapters/one.md', status: 'needs-review', tags: ['harbour', 'night'], updatedAt: '2026-12-10T10:00:00.000Z' }
const note = { path: 'research/notes/tides.md', status: 'draft', tags: [], updatedAt: '2026-11-01T10:00:00.000Z' }
const milestones = [{ id: 'm1', label: 'First draft', createdAt: '2026-12-01T00:00:00.000Z' }]

describe('search filters', () => {
  it('filters by tag, status, type, date and milestone together', () => {
    expect(documentMatchesFilters(page, { ...EMPTY_FILTERS, tag: 'harbour', status: 'needs-review', nodeType: 'manuscript' }, milestones)).toBe(true)
    expect(documentMatchesFilters(page, { ...EMPTY_FILTERS, tag: 'sea' }, milestones)).toBe(false)
    expect(documentMatchesFilters(note, { ...EMPTY_FILTERS, nodeType: 'manuscript' }, milestones)).toBe(false)
    expect(documentMatchesFilters(note, { ...EMPTY_FILTERS, nodeType: 'note' }, milestones)).toBe(true)
    expect(documentMatchesFilters(page, { ...EMPTY_FILTERS, updatedSince: '2026-12-05' }, milestones)).toBe(true)
    expect(documentMatchesFilters(note, { ...EMPTY_FILTERS, updatedSince: '2026-12-05' }, milestones)).toBe(false)
    expect(documentMatchesFilters(page, { ...EMPTY_FILTERS, milestoneId: 'm1' }, milestones)).toBe(true)
    expect(documentMatchesFilters(note, { ...EMPTY_FILTERS, milestoneId: 'm1' }, milestones)).toBe(false)
    expect(documentMatchesFilters(page, { ...EMPTY_FILTERS, milestoneId: 'gone' }, milestones)).toBe(false)
  })

  it('round-trips a search through its saved conditions', () => {
    const filters = { ...EMPTY_FILTERS, tag: 'harbour', nodeType: 'note' as const, milestoneId: 'm1' }
    const conditions = toConditions('  lighthouse ', filters)
    expect(conditions).toEqual([
      { field: 'text', op: 'contains', value: 'lighthouse' },
      { field: 'tag', op: 'eq', value: 'harbour' },
      { field: 'nodeType', op: 'eq', value: 'note' },
      { field: 'milestone', op: 'changedSince', value: 'm1' }
    ])
    expect(fromConditions(conditions)).toEqual({ text: 'lighthouse', filters })
  })

  it('keeps snippet text as text, marking only the matches', () => {
    expect(snippetParts('a <mark>beam</mark> <img src=x onerror=alert(1)>')).toEqual([
      { text: 'a ', marked: false },
      { text: 'beam', marked: true },
      { text: ' <img src=x onerror=alert(1)>', marked: false }
    ])
  })
})
