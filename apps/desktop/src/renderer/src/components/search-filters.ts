import type { SearchFilters } from '@pecie/domain'
import type { SavedSearchCondition } from '@pecie/schemas'

export { documentKind, documentMatchesFilters } from '@pecie/domain'
export type { SearchFilters, SearchMilestone } from '@pecie/domain'

export const EMPTY_FILTERS: SearchFilters = { tag: '', status: '', nodeType: '', updatedSince: '', milestoneId: '' }

export function hasActiveFilters(filters: SearchFilters): boolean {
  return Object.values(filters).some(Boolean)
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
