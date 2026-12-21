import { useEffect, useMemo, useRef, useState } from 'react'

import type { SavedSearch, SearchDocumentsResponse } from '@pecie/schemas'
import { Button, Dialog, Icon, IconButton } from '@pecie/ui'

import { t } from '../i18n'
import {
  documentKind,
  documentMatchesFilters,
  EMPTY_FILTERS,
  fromConditions,
  hasActiveFilters,
  snippetParts,
  toConditions,
  type SearchFilters
} from './search-filters'
import type { GlobalSearchDialogProps } from './types'
import { documentStatusLabel } from './utils'

const EMPTY_RESULTS: SearchDocumentsResponse['results'] = { nodes: [], content: [], attachments: [] }

function groupCount(results: SearchDocumentsResponse['results']): number {
  return results.nodes.length + results.content.length + results.attachments.length
}

/** Index snippets carry `<mark>` around matches; everything else is shown as plain text. */
function Snippet({ value }: { value: string }): React.JSX.Element {
  return (
    <span>
      {snippetParts(value).map((part, index) => (part.marked ? <mark key={index}>{part.text}</mark> : part.text))}
    </span>
  )
}

export function GlobalSearchDialog({
  open,
  locale,
  projectPath,
  documents,
  milestones,
  onClose,
  onOpenDocument,
  onOpenAttachment
}: GlobalSearchDialogProps): React.JSX.Element | null {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS)
  const [results, setResults] = useState<SearchDocumentsResponse['results']>(EMPTY_RESULTS)
  const [busy, setBusy] = useState(false)
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([])
  const [savingName, setSavingName] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0)
    void window.pecie
      .invokeSafe('search:listSaved', { projectPath })
      .then((response) => setSavedSearches(response.searches))
      .catch(() => setSavedSearches([]))
    return () => window.clearTimeout(timer)
  }, [open, projectPath])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setFilters(EMPTY_FILTERS)
      setSavingName(null)
      setResults(EMPTY_RESULTS)
      setBusy(false)
      return
    }

    if (!query.trim()) {
      setResults(EMPTY_RESULTS)
      return
    }

    let active = true
    const timer = window.setTimeout(() => {
      setBusy(true)
      void window.pecie
        .invokeSafe('search:query', {
          projectPath,
          query,
          // With filters on, the text narrows a wider pool of pages.
          limit: hasActiveFilters(filters) ? 200 : 8
        })
        .then((response) => {
          if (active) {
            setResults(response.results)
          }
        })
        .catch(() => {
          if (active) {
            setResults(EMPTY_RESULTS)
          }
        })
        .finally(() => {
          if (active) {
            setBusy(false)
          }
        })
    }, 220)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [filters, open, projectPath, query])

  const filtering = hasActiveFilters(filters)
  const tags = useMemo(() => [...new Set(documents.flatMap((document) => document.tags))].sort((a, b) => a.localeCompare(b, locale)), [documents, locale])
  const statuses = useMemo(() => [...new Set(documents.map((document) => document.status).filter(Boolean))].sort(), [documents])
  const filteredPages = useMemo(() => {
    if (!filtering) return []
    const textMatches = query.trim() ? new Set([...results.nodes, ...results.content].map((result) => result.documentId)) : null
    return documents.filter(
      (document) => documentMatchesFilters(document, filters, milestones) && (!textMatches || textMatches.has(document.documentId))
    )
  }, [documents, filtering, filters, milestones, query, results])
  const totalResults = filtering ? filteredPages.length : groupCount(results)
  const canSave = Boolean(query.trim()) || filtering

  if (!open) {
    return null
  }

  const updateFilter = <TKey extends keyof SearchFilters>(key: TKey, value: SearchFilters[TKey]): void => {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  const saveSearch = async (): Promise<void> => {
    if (!savingName?.trim()) return
    const response = await window.pecie.invokeSafe('search:save', {
      projectPath,
      label: savingName.trim(),
      conditions: toConditions(query, filters)
    })
    setSavedSearches(response.searches)
    setSavingName(null)
  }

  return (
    <Dialog open={open} onClose={onClose} size="wide" icon="search" title={t(locale, 'globalSearchTitle')}>
      <div className="dialog-form">
        <label className="field">
          <span>{t(locale, 'globalSearchField')}</span>
          <input
            ref={inputRef}
            placeholder={t(locale, 'globalSearchPlaceholder')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <fieldset className="search-filters">
          <legend>{t(locale, 'searchFiltersLegend')}</legend>
          <label className="field">
            <span>{t(locale, 'searchFilterTag')}</span>
            <select onChange={(event) => updateFilter('tag', event.target.value)} value={filters.tag}>
              <option value="">{t(locale, 'searchFilterAny')}</option>
              {tags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t(locale, 'statusLabel')}</span>
            <select onChange={(event) => updateFilter('status', event.target.value)} value={filters.status}>
              <option value="">{t(locale, 'searchFilterAny')}</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {documentStatusLabel(locale, status)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t(locale, 'searchFilterType')}</span>
            <select onChange={(event) => updateFilter('nodeType', event.target.value as SearchFilters['nodeType'])} value={filters.nodeType}>
              <option value="">{t(locale, 'searchFilterAny')}</option>
              <option value="manuscript">{t(locale, 'searchFilterTypeManuscript')}</option>
              <option value="note">{t(locale, 'searchFilterTypeNote')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t(locale, 'searchFilterChangedSince')}</span>
            <input onChange={(event) => updateFilter('updatedSince', event.target.value)} type="date" value={filters.updatedSince} />
          </label>
          <label className="field">
            <span>{t(locale, 'searchFilterMilestone')}</span>
            <select onChange={(event) => updateFilter('milestoneId', event.target.value)} value={filters.milestoneId}>
              <option value="">{t(locale, 'searchFilterAny')}</option>
              {milestones.map((milestone) => (
                <option key={milestone.id} value={milestone.id}>
                  {milestone.label}
                </option>
              ))}
            </select>
          </label>
          {filtering ? (
            <Button onClick={() => setFilters(EMPTY_FILTERS)} size="sm" variant="ghost">
              {t(locale, 'searchFiltersClear')}
            </Button>
          ) : null}
        </fieldset>

        <section aria-label={t(locale, 'savedSearchesTitle')} className="saved-searches">
          <h3>{t(locale, 'savedSearchesTitle')}</h3>
          {savedSearches.length > 0 ? (
            <ul className="saved-searches__list">
              {savedSearches.map((search) => (
                <li className="saved-searches__item" key={search.id}>
                  <button
                    className="saved-searches__apply"
                    onClick={() => {
                      const restored = fromConditions(search.query.conditions)
                      setQuery(restored.text)
                      setFilters(restored.filters)
                    }}
                    type="button"
                  >
                    {search.label}
                  </button>
                  <IconButton
                    aria-label={t(locale, 'savedSearchDelete', { label: search.label })}
                    onClick={() =>
                      void window.pecie
                        .invokeSafe('search:deleteSaved', { projectPath, id: search.id })
                        .then((response) => setSavedSearches(response.searches))
                    }
                    size="sm"
                  >
                    <Icon name="x-lg" />
                  </IconButton>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-copy">{t(locale, 'savedSearchesEmpty')}</p>
          )}
          {savingName === null ? (
            <Button disabled={!canSave} onClick={() => setSavingName('')} size="sm" variant="secondary">
              <Icon name="bookmark-star" />
              {t(locale, 'savedSearchSave')}
            </Button>
          ) : (
            <form
              className="saved-searches__form"
              onSubmit={(event) => {
                event.preventDefault()
                void saveSearch()
              }}
            >
              <label className="field">
                <span>{t(locale, 'savedSearchName')}</span>
                {/* eslint-disable-next-line jsx-a11y/no-autofocus -- the name field is what the writer asked for */}
                <input autoFocus onChange={(event) => setSavingName(event.target.value)} value={savingName} />
              </label>
              <Button disabled={!savingName.trim()} size="sm" type="submit">
                {t(locale, 'save')}
              </Button>
              <Button onClick={() => setSavingName(null)} size="sm" variant="ghost">
                {t(locale, 'cancel')}
              </Button>
            </form>
          )}
        </section>

        <div className="global-search-summary" role="status" aria-live="polite">
          <span>{busy ? t(locale, 'searching') : t(locale, 'searchResultsCount', { count: String(totalResults) })}</span>
          <span>{t(locale, 'globalSearchScope')}</span>
        </div>

        {filtering ? (
          <section className="context-card context-card--soft">
            <div className="context-card__heading">
              <h3>{t(locale, 'searchGroupFiltered')}</h3>
              <span className="count-chip">{filteredPages.length}</span>
            </div>
            {filteredPages.length > 0 ? (
              <div className="global-search-list">
                {filteredPages.map((document) => (
                  <button className="global-search-item" key={document.documentId} onClick={() => onOpenDocument(document.documentId)} type="button">
                    <strong>{document.title}</strong>
                    <small>{document.path}</small>
                    <span>
                      {[
                        documentKind(document.path) === 'note' ? t(locale, 'searchFilterTypeNote') : t(locale, 'searchFilterTypeManuscript'),
                        document.status ? documentStatusLabel(locale, document.status) : '',
                        ...document.tags.map((tag) => `#${tag}`)
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted-copy">{t(locale, 'noSearchResults')}</p>
            )}
          </section>
        ) : (
          <div className="global-search-layout">
            <section className="context-card context-card--soft">
              <div className="context-card__heading">
                <h3>{t(locale, 'searchGroupNodes')}</h3>
                <span className="count-chip">{results.nodes.length}</span>
              </div>
              {results.nodes.length > 0 ? (
                <div className="global-search-list">
                  {results.nodes.map((result) => (
                    <button className="global-search-item" key={`node-${result.nodeId}`} onClick={() => onOpenDocument(result.documentId)} type="button">
                      <strong>{result.title}</strong>
                      <small>{result.path}</small>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted-copy">{t(locale, 'noSearchResults')}</p>
              )}
            </section>

            <section className="context-card context-card--soft">
              <div className="context-card__heading">
                <h3>{t(locale, 'searchGroupContent')}</h3>
                <span className="count-chip">{results.content.length}</span>
              </div>
              {results.content.length > 0 ? (
                <div className="global-search-list">
                  {results.content.map((result) => (
                    <button
                      className="global-search-item"
                      key={`content-${result.nodeId}-${result.snippet}`}
                      onClick={() => onOpenDocument(result.documentId)}
                      type="button"
                    >
                      <strong>{result.title}</strong>
                      <small>{result.path}</small>
                      <Snippet value={result.snippet} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted-copy">{t(locale, 'noSearchResults')}</p>
              )}
            </section>

            <section className="context-card context-card--soft">
              <div className="context-card__heading">
                <h3>{t(locale, 'searchGroupAttachments')}</h3>
                <span className="count-chip">{results.attachments.length}</span>
              </div>
              {results.attachments.length > 0 ? (
                <div className="global-search-list">
                  {results.attachments.map((result) => (
                    <button
                      className="global-search-item"
                      key={`attachment-${result.relativePath}`}
                      onClick={() => onOpenAttachment(result.relativePath)}
                      type="button"
                    >
                      <strong>{result.name}</strong>
                      <small>{result.relativePath}</small>
                      <Snippet value={result.snippet || result.name} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted-copy">{t(locale, 'noSearchResults')}</p>
              )}
            </section>
          </div>
        )}

        <div className="dialog-actions dialog-actions--end">
          <Button onClick={onClose} size="sm" type="button" variant="ghost">
            {t(locale, 'close')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
