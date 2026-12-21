import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Button, Icon } from '@pecie/ui'

import { t } from '../i18n'
import { registerPendingText } from '../hooks/pending-saves'
import type { ScriveningsViewProps } from './types'
import { getWordCount } from './utils'

type SheetState = 'saved' | 'dirty' | 'saving' | 'error'

const AUTOSAVE_DELAY_MS = 1200

/** Grows a sheet's text area with its content, so the pages read as one continuous text. */
function fitToContent(textarea: HTMLTextAreaElement | null): void {
  if (!textarea) return
  textarea.style.height = 'auto'
  textarea.style.height = `${textarea.scrollHeight}px`
}

export function ScriveningsView({
  locale,
  title,
  documents,
  scopeDocumentIds,
  selectedNodeId,
  onOpenInEditor,
  onSaveDocument
}: ScriveningsViewProps): React.JSX.Element {
  const [chosenIds, setChosenIds] = useState<Set<string>>(() => new Set(scopeDocumentIds))
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [sheetStates, setSheetStates] = useState<Record<string, SheetState>>({})
  const [pickerOpen, setPickerOpen] = useState(false)
  const timersRef = useRef(new Map<string, number>())
  const draftsRef = useRef(drafts)
  draftsRef.current = drafts

  // A new selection in the binder starts a new composite; ticking pages here refines it.
  const scopeKey = scopeDocumentIds.join('|')
  useEffect(() => {
    setChosenIds(new Set(scopeKey ? scopeKey.split('|') : []))
  }, [scopeKey])

  const sheets = useMemo(() => documents.filter((document) => chosenIds.has(document.documentId)), [chosenIds, documents])

  const saveSheet = useCallback(
    async (documentId: string): Promise<boolean> => {
      const timer = timersRef.current.get(documentId)
      if (timer !== undefined) window.clearTimeout(timer)
      timersRef.current.delete(documentId)
      const body = draftsRef.current[documentId]
      if (body === undefined) return true
      setSheetStates((current) => ({ ...current, [documentId]: 'saving' }))
      try {
        await onSaveDocument(documentId, body)
        setDrafts((current) => {
          if (current[documentId] !== body) return current
          const next = { ...current }
          delete next[documentId]
          return next
        })
        setSheetStates((current) => ({ ...current, [documentId]: draftsRef.current[documentId] === body ? 'saved' : 'dirty' }))
        return true
      } catch {
        setSheetStates((current) => ({ ...current, [documentId]: 'error' }))
        return false
      }
    },
    [onSaveDocument]
  )

  const saveAll = useCallback(() => {
    for (const documentId of Object.keys(draftsRef.current)) void saveSheet(documentId)
  }, [saveSheet])

  useEffect(
    () =>
      registerPendingText(async () => {
        // One at a time: every save also updates the project's own files.
        let saved = true
        for (const documentId of Object.keys(draftsRef.current)) saved = (await saveSheet(documentId)) && saved
        return saved
      }),
    [saveSheet]
  )

  // Leaving the view never drops what was typed.
  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer)
      for (const documentId of Object.keys(draftsRef.current)) void saveSheet(documentId)
    }
  }, [saveSheet])

  const updateDraft = (documentId: string, body: string): void => {
    setDrafts((current) => ({ ...current, [documentId]: body }))
    setSheetStates((current) => ({ ...current, [documentId]: 'dirty' }))
    const existing = timersRef.current.get(documentId)
    if (existing !== undefined) window.clearTimeout(existing)
    timersRef.current.set(
      documentId,
      window.setTimeout(() => void saveSheet(documentId), AUTOSAVE_DELAY_MS)
    )
  }

  const toggleChosen = (documentId: string): void => {
    setChosenIds((current) => {
      const next = new Set(current)
      if (next.has(documentId)) next.delete(documentId)
      else next.add(documentId)
      return next
    })
  }

  const stateLabel = (state: SheetState | undefined): string | null => {
    if (state === 'dirty') return t(locale, 'scriveningsUnsaved')
    if (state === 'saving') return t(locale, 'scriveningsSaving')
    if (state === 'saved') return t(locale, 'scriveningsSaved')
    if (state === 'error') return t(locale, 'scriveningsSaveFailed')
    return null
  }

  return (
    <section className="workspace-alt-view scrivenings-view">
      <div className="workspace-alt-view__header workspace-alt-view__header--split">
        <div>
          <h2>{t(locale, 'scriveningsTitle')}</h2>
          <p>{title}</p>
        </div>
        <Button aria-controls="scrivenings-picker" aria-expanded={pickerOpen} onClick={() => setPickerOpen((open) => !open)} size="sm" variant="secondary">
          <Icon name="check2-square" />
          {t(locale, 'scriveningsChoosePages', { count: String(sheets.length), total: String(documents.length) })}
        </Button>
      </div>

      {pickerOpen ? (
        <fieldset className="scrivenings-picker" id="scrivenings-picker">
          <legend>{t(locale, 'scriveningsPickerLegend')}</legend>
          <div className="scrivenings-picker__actions">
            <Button onClick={() => setChosenIds(new Set(documents.map((document) => document.documentId)))} size="sm" variant="ghost">
              {t(locale, 'scriveningsSelectAll')}
            </Button>
            <Button onClick={() => setChosenIds(new Set(scopeDocumentIds))} size="sm" variant="ghost">
              {t(locale, 'scriveningsUseBinderSelection')}
            </Button>
          </div>
          <ul>
            {documents.map((document) => (
              <li key={document.documentId} style={{ '--scrivenings-depth': document.depth } as React.CSSProperties}>
                <label>
                  <input checked={chosenIds.has(document.documentId)} onChange={() => toggleChosen(document.documentId)} type="checkbox" />
                  <span>{document.title}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}

      {sheets.length === 0 ? (
        <p className="muted-copy">{t(locale, 'scriveningsEmpty')}</p>
      ) : (
        <div className="scrivenings-stack">
          {sheets.map((document) => {
            const body = drafts[document.documentId] ?? document.body
            const state = sheetStates[document.documentId]
            const label = stateLabel(state)
            return (
              <article
                aria-labelledby={`scrivenings-title-${document.documentId}`}
                className={`scrivenings-sheet${document.nodeId === selectedNodeId ? ' scrivenings-sheet--selected' : ''}`}
                key={document.documentId}
              >
                <header className="scrivenings-sheet__header">
                  <h3 id={`scrivenings-title-${document.documentId}`}>{document.title}</h3>
                  <span className="scrivenings-sheet__meta">
                    {getWordCount(body).toLocaleString(locale)} {t(locale, 'wordCount').toLowerCase()}
                    {label ? (
                      <span className={`scrivenings-sheet__state scrivenings-sheet__state--${state}`} role={state === 'error' ? 'alert' : 'status'}>
                        {label}
                      </span>
                    ) : null}
                  </span>
                  <Button onClick={() => onOpenInEditor(document.nodeId)} size="sm" variant="ghost">
                    {t(locale, 'scriveningsOpenInEditor')}
                  </Button>
                </header>
                <textarea
                  aria-label={t(locale, 'scriveningsSheetLabel', { title: document.title })}
                  className="scrivenings-sheet__content"
                  onBlur={() => void saveSheet(document.documentId)}
                  onKeyDown={(event) => {
                    // Ctrl+S saves every sheet, as it saves the page in the editor.
                    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
                      event.preventDefault()
                      saveAll()
                    }
                  }}
                  onChange={(event) => {
                    updateDraft(document.documentId, event.target.value)
                    fitToContent(event.target)
                  }}
                  ref={fitToContent}
                  spellCheck
                  value={body}
                />
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
