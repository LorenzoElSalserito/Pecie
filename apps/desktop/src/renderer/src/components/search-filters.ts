import type { SavedSearchCondition } from '@pecie/schemas'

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

export const EMPTY_FILTERS: SearchFilters = { tag: '', status: '', nodeType: '', updatedSince: '', milestoneId: '' }

/** Writing pages live under docs/, notes under research/notes/. */
export function documentKind(path: string): 'manuscript' | 'note' {
  return path.startsWith('research/notes/') ? 'note' : 'manuscript'
}

export function hasActiveFilters(filters: SearchFilters): boolean {
  return Object.values(filters).some(Boolean)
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

/** The saved form of a search: the same `and` of conditions the project file stores. */
export function toConditions(text: string, filters: SearchFilters): SavedSearchCondition[] {
  const conditions: SavedSearchCondition[] = []
  if (text.trim()) conditions.push({ field: 'text', op: 'contains', value: text.trim() })
  if (filters.tag) conditions.push({ field: 'tag', op: 'eq', value: filters.tag })
  if (filters.status) conditions.push({ field: 'status', op: 'eq', value: filters.status })
  if (filters.nodeType) conditions.push({ field: 'nodeType', op: 'eq', value: filters.nodeType })
  if (filters.updatedSince) conditions.push({ field: 'updatedAt', op: 'gte', value: filters.updatedSince })
  if (filters.milestoneId) conditions.push({ field: 'milestone', op: 'changedSince', value: filters.milestoneId })
  return conditions
}

export function fromConditions(conditions: SavedSearchCondition[]): { text: string; filters: SearchFilters } {
  const filters = { ...EMPTY_FILTERS }
  let text = ''
  for (const condition of conditions) {
    if (condition.field === 'text') text = condition.value
    else if (condition.field === 'tag') filters.tag = condition.value
    else if (condition.field === 'status') filters.status = condition.value
    else if (condition.field === 'nodeType' && (condition.value === 'manuscript' || condition.value === 'note')) filters.nodeType = condition.value
    else if (condition.field === 'updatedAt') filters.updatedSince = condition.value
    else if (condition.field === 'milestone') filters.milestoneId = condition.value
  }
  return { text, filters }
}

/** Splits an index snippet on its `<mark>` tags, so the text renders as text and never as HTML. */
export function snippetParts(snippet: string): Array<{ text: string; marked: boolean }> {
  const parts: Array<{ text: string; marked: boolean }> = []
  let marked = false
  for (const piece of snippet.split(/(<mark>|<\/mark>)/)) {
    if (piece === '<mark>') marked = true
    else if (piece === '</mark>') marked = false
    else if (piece) parts.push({ text: piece, marked })
  }
  return parts
}
