import { UserFacingError } from '@pecie/schemas'
import { randomUUID } from 'node:crypto'

import type {
  DeleteSavedSearchRequest,
  DeleteSavedSearchResponse,
  ListSavedSearchesRequest,
  ListSavedSearchesResponse,
  SavedSearch,
  SavedSearchCondition,
  SaveSavedSearchRequest,
  SaveSavedSearchResponse
} from '@pecie/schemas'

import { ProjectFileSystem } from '../fs/project-file-system'

/** Saved searches live in the project, so they travel with it and enter its history. */
const SAVED_SEARCHES_PATH = 'saved-searches.json'

const FIELD_OPS: Record<SavedSearchCondition['field'], SavedSearchCondition['op']> = {
  text: 'contains',
  tag: 'eq',
  status: 'eq',
  nodeType: 'eq',
  updatedAt: 'gte',
  milestone: 'changedSince'
}

function normalizeCondition(value: unknown): SavedSearchCondition | null {
  if (!value || typeof value !== 'object') return null
  const { field, op, value: conditionValue } = value as Record<string, unknown>
  if (typeof field !== 'string' || !(field in FIELD_OPS)) return null
  const knownField = field as SavedSearchCondition['field']
  if (op !== FIELD_OPS[knownField] || typeof conditionValue !== 'string' || !conditionValue.trim()) return null
  return { field: knownField, op: FIELD_OPS[knownField], value: conditionValue.trim() }
}

function normalizeSearch(value: unknown): SavedSearch | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  const query = candidate.query as Record<string, unknown> | undefined
  if (typeof candidate.id !== 'string' || typeof candidate.label !== 'string' || !candidate.label.trim() || !Array.isArray(query?.conditions)) {
    return null
  }
  const conditions = query.conditions.map(normalizeCondition).filter((condition): condition is SavedSearchCondition => condition !== null)
  if (conditions.length === 0) return null
  return {
    id: candidate.id,
    label: candidate.label.trim(),
    query: { type: 'and', conditions },
    createdAt: typeof candidate.createdAt === 'string' ? candidate.createdAt : new Date(0).toISOString()
  }
}

export class SavedSearchService {
  public constructor(private readonly fileSystem: ProjectFileSystem = new ProjectFileSystem()) {}

  public async list(input: ListSavedSearchesRequest): Promise<ListSavedSearchesResponse> {
    return { searches: await this.read(input.projectPath) }
  }

  public async save(input: SaveSavedSearchRequest): Promise<SaveSavedSearchResponse> {
    const saved = normalizeSearch({
      id: `search-${randomUUID()}`,
      label: input.label,
      query: { type: 'and', conditions: input.conditions },
      createdAt: new Date().toISOString()
    })
    if (!saved) {
      throw new UserFacingError('saved-search-invalid')
    }
    // Saving under an existing name replaces that search.
    const searches = [...(await this.read(input.projectPath)).filter((search) => search.label !== saved.label), saved]
    await this.write(input.projectPath, searches)
    return { searches, saved }
  }

  public async delete(input: DeleteSavedSearchRequest): Promise<DeleteSavedSearchResponse> {
    const searches = (await this.read(input.projectPath)).filter((search) => search.id !== input.id)
    await this.write(input.projectPath, searches)
    return { searches }
  }

  private async read(projectPath: string): Promise<SavedSearch[]> {
    const stored = await this.fileSystem.readJson<{ searches?: unknown }>(projectPath, SAVED_SEARCHES_PATH).catch(() => null)
    if (!stored || !Array.isArray(stored.searches)) return []
    return stored.searches.map(normalizeSearch).filter((search): search is SavedSearch => search !== null)
  }

  private async write(projectPath: string, searches: SavedSearch[]): Promise<void> {
    await this.fileSystem.writeJson(projectPath, SAVED_SEARCHES_PATH, { version: 1, searches })
  }
}
