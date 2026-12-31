/** The statuses a page can be given. */
export const DOCUMENT_STATUSES = ['draft', 'in-progress', 'needs-review', 'final'] as const

/** What a search over the pages of a project may ask, whoever asks: the search window or an assistant. */
export type SearchFilters = {
  tag: string
  status: string
  nodeType: '' | 'manuscript' | 'note'
  /** A day as `YYYY-MM-DD`: pages changed on or after it. */
  updatedSince: string
  /** A milestone id: pages changed since that milestone. */
  milestoneId: string
}

export type SearchMilestone = { id: string; label: string; createdAt: string }

/** Writing pages live under docs/, notes under research/notes/. */
export function documentKind(path: string): 'manuscript' | 'note' {
  return path.startsWith('research/notes/') ? 'note' : 'manuscript'
}

export function documentMatchesFilters(
  document: { path: string; status: string; tags: string[]; updatedAt: string },
  filters: SearchFilters,
  milestones: SearchMilestone[]
): boolean {
  if (filters.tag && !document.tags.includes(filters.tag)) return false
  if (filters.status && document.status !== filters.status) return false
  if (filters.nodeType && documentKind(document.path) !== filters.nodeType) return false
  const updatedAt = Date.parse(document.updatedAt)
  if (filters.updatedSince) {
    const since = new Date(`${filters.updatedSince}T00:00:00`).getTime()
    if (!(updatedAt >= since)) return false
  }
  if (filters.milestoneId) {
    const milestone = milestones.find((entry) => entry.id === filters.milestoneId)
    if (!milestone || !(updatedAt >= Date.parse(milestone.createdAt))) return false
  }
  return true
}

const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase()

/**
 * Finds words in text the way the search index of the app does: whole beginnings of words, without
 * case or accents, and a word written with a dash as its parts in a row. Undefined when the query
 * holds no word.
 */
export function wordMatcher(query: string): { every: (text: string) => boolean; some: (text: string) => boolean } | undefined {
  const patterns = plain(query)
    .split(/\s+/)
    .map((word) => word.match(/[\p{L}\p{N}]+/gu))
    .filter((parts) => parts !== null)
    .map((parts) => new RegExp(`(?<![\\p{L}\\p{N}])${parts.join('[^\\p{L}\\p{N}]+')}`, 'u'))
  if (patterns.length === 0) return undefined
  const test = (text: string) => (pattern: RegExp) => pattern.test(text)
  return {
    every: (text) => patterns.every(test(plain(text))),
    some: (text) => patterns.some(test(plain(text)))
  }
}
