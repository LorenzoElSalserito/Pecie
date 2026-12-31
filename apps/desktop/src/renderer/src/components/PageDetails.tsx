import { useEffect, useState } from 'react'

import { DOCUMENT_STATUSES } from '@pecie/domain'
import type { SupportedLocale } from '@pecie/schemas'

import { t } from '../i18n'
import type { PageDetailsPatch, WorkspaceDocumentSummary } from './types'
import { documentStatusLabel } from './utils'

function splitTags(value: string): string[] {
  return value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
}

/**
 * Status, tags, summary and export inclusion of the open page. Text fields save when they lose
 * focus (or on Enter for tags); the status and the checkbox save at once.
 */
export function PageDetails({
  locale,
  page,
  onChange
}: {
  locale: SupportedLocale
  page: WorkspaceDocumentSummary
  onChange: (patch: PageDetailsPatch) => Promise<void>
}): React.JSX.Element {
  const [tagsDraft, setTagsDraft] = useState(page.tags.join(', '))
  const [summaryDraft, setSummaryDraft] = useState(page.summary)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setTagsDraft(page.tags.join(', '))
    setSummaryDraft(page.summary)
  }, [page.documentId, page.summary, page.tags])

  const save = (patch: PageDetailsPatch): void => {
    setFailed(false)
    void onChange(patch).catch(() => setFailed(true))
  }
  const statusOptions = DOCUMENT_STATUSES.includes(page.status as (typeof DOCUMENT_STATUSES)[number]) || !page.status
    ? DOCUMENT_STATUSES
    : [...DOCUMENT_STATUSES, page.status]

  return (
    <div className="page-details">
      <label className="field">
        <span>{t(locale, 'statusLabel')}</span>
        <select onChange={(event) => save({ status: event.target.value })} value={page.status || 'draft'}>
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {documentStatusLabel(locale, status)}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>{t(locale, 'pageDetailsTags')}</span>
        <input
          onBlur={() => {
            if (tagsDraft !== page.tags.join(', ')) save({ tags: splitTags(tagsDraft) })
          }}
          onChange={(event) => setTagsDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              save({ tags: splitTags(tagsDraft) })
            }
          }}
          placeholder={t(locale, 'pageDetailsTagsPlaceholder')}
          value={tagsDraft}
        />
      </label>
      <label className="field">
        <span>{t(locale, 'pageDetailsSummary')}</span>
        <textarea
          onBlur={() => {
            if (summaryDraft !== page.summary) save({ summary: summaryDraft })
          }}
          onChange={(event) => setSummaryDraft(event.target.value)}
          rows={3}
          value={summaryDraft}
        />
      </label>
      <label className="page-details__check">
        <input checked={page.includeInExport} onChange={(event) => save({ includeInExport: event.target.checked })} type="checkbox" />
        <span>{t(locale, 'pageDetailsIncludeInExport')}</span>
      </label>
      {failed ? (
        <p className="page-details__error" role="alert">
          {t(locale, 'pageDetailsSaveFailed')}
        </p>
      ) : null}
    </div>
  )
}
