import { useCallback, useEffect, useRef, useState } from 'react'

import { readUserError, type AuthorProfile, type DocumentRecord, type SupportedLocale } from '@pecie/schemas'

import { t } from '../i18n'
import { describeError } from '../components/utils'
import type { LoadedProject, SaveState, VisibleBinderNode } from '../components/types'
import { decideExternalChange, type ExternalChangeOutcome } from './external-document-change'
import { registerPendingText } from './pending-saves'

export function useDocumentEditor(
  locale: SupportedLocale,
  project: NonNullable<LoadedProject>,
  selectedNode: VisibleBinderNode | null,
  reloadToken: number,
  authorProfile: AuthorProfile,
  onDocumentSaved?: (document: DocumentRecord) => void,
  onManualSaved?: () => void,
  onExternalChange?: (outcome: ExternalChangeOutcome) => void
): {
  draftTitle: string
  draftBody: string
  documentId: string | null
  saveState: SaveState
  statusMessage: string
  setDraftTitle: (value: string) => void
  setDraftBody: (value: string) => void
  /** Sets the body from outside the editor (a merged note, for instance), so the editor shows it. */
  replaceDraftBody: (value: string) => void
  /** Changes whenever the body comes from somewhere other than typing; the editor then takes it in. */
  bodyRevision: number
  saveNow: (mode?: 'manual' | 'autosave') => Promise<boolean>
} {
  const [document, setDocument] = useState<DocumentRecord | null>(null)
  const [draftTitle, setDraftTitleState] = useState('')
  const [draftBody, setDraftBodyState] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [statusMessage, setStatusMessage] = useState(t(locale, 'selectDocument'))
  const [bodyRevision, setBodyRevision] = useState(0)
  const autosaveTimerRef = useRef<number | null>(null)
  const [externalReloadToken, setExternalReloadToken] = useState(0)
  const reloadForExternalChangeRef = useRef(false)
  const savingRef = useRef(false)
  const reloadAfterSaveRef = useRef(false)
  const hasUnsavedChangesRef = useRef(false)
  hasUnsavedChangesRef.current = document !== null && (draftTitle !== document.title || draftBody !== document.body)
  // Callbacks are read through refs: the parent passes new ones on every render, and a new saveNow
  // would restart the autosave timer and hide the saving state while a save is running.
  const onExternalChangeRef = useRef(onExternalChange)
  onExternalChangeRef.current = onExternalChange
  const onDocumentSavedRef = useRef(onDocumentSaved)
  onDocumentSavedRef.current = onDocumentSaved
  const onManualSavedRef = useRef(onManualSaved)
  onManualSavedRef.current = onManualSaved

  // What the disk holds, in the forms the editor may show it: as it was sent and as it came back.
  const savedVersionsRef = useRef<{ title: string; body: string }[]>([])
  const latestRef = useRef({ documentId: null as string | null, title: '', body: '' })
  latestRef.current = { documentId: document?.documentId ?? null, title: draftTitle, body: draftBody }
  const runningSaveRef = useRef<Promise<boolean>>(Promise.resolve(true))
  const saveNowRef = useRef<(mode?: 'manual' | 'autosave') => Promise<boolean>>(() => Promise.resolve(true))

  const hasWaitingText = useCallback((): boolean => {
    const { documentId, title, body } = latestRef.current
    return documentId !== null && !savedVersionsRef.current.some((saved) => saved.title === title && saved.body === body)
  }, [])

  /** Saves the text the autosave has not reached yet, after the save already running if there is one. */
  const saveWaitingText = useCallback(async (): Promise<boolean> => {
    await runningSaveRef.current
    while (hasWaitingText()) {
      if (!(await saveNowRef.current('autosave'))) return false
    }
    return true
  }, [hasWaitingText])

  useEffect(() => registerPendingText(saveWaitingText), [saveWaitingText])

  // Leaving the editor never drops what was typed.
  useEffect(
    () => () => {
      void saveWaitingText()
    },
    [saveWaitingText]
  )

  const replaceDraftBody = useCallback((value: string) => {
    setDraftBodyState(value)
    setBodyRevision((current) => current + 1)
  }, [])

  const reloadForExternalChange = useCallback(() => {
    reloadForExternalChangeRef.current = true
    setExternalReloadToken((current) => current + 1)
  }, [])

  useEffect(() => {
    let isActive = true
    const documentId = selectedNode?.documentId
    const isExternalReload = reloadForExternalChangeRef.current
    reloadForExternalChangeRef.current = false

    const open = async (): Promise<void> => {
      // Another page takes the place of this one: first save what was typed here. If that fails, the text stays on
      // the screen with the reason. A reload of the same page is asked for by who has just written it.
      if (latestRef.current.documentId !== documentId && hasWaitingText() && !(await saveWaitingText())) return
      if (!isActive) return

      if (!documentId) {
        savedVersionsRef.current = []
        setDocument(null)
        setDraftTitleState('')
        setDraftBodyState('')
        setBodyRevision((current) => current + 1)
        setSaveState('idle')
        setStatusMessage(t(locale, 'selectDocument'))
        return
      }

      setSaveState('saving')
      setStatusMessage(t(locale, 'loadingDocument'))
      try {
        const response = await window.pecie.invokeSafe('document:load', { projectPath: project.projectPath, documentId })
        if (!isActive) return
        savedVersionsRef.current = [{ title: response.document.title, body: response.document.body }]
        setDocument(response.document)
        setDraftTitleState(response.document.title)
        setDraftBodyState(response.document.body)
        setBodyRevision((current) => current + 1)
        setSaveState('idle')
        setStatusMessage(t(locale, isExternalReload ? 'documentUpdatedByPlugin' : 'documentLoaded'))
        if (isExternalReload) {
          onExternalChangeRef.current?.('reloaded')
        }
      } catch (error: unknown) {
        if (!isActive) return
        setSaveState('error')
        setStatusMessage(describeError(locale, error, 'loadError'))
      }
    }
    void open()

    return () => {
      isActive = false
    }
  }, [externalReloadToken, hasWaitingText, locale, project.projectPath, reloadToken, saveWaitingText, selectedNode?.documentId])

  const openDocumentId = document?.documentId ?? null
  useEffect(() => {
    if (!openDocumentId) {
      return
    }

    return window.pecie.onDocumentChanged((change) => {
      if (change.projectPath !== project.projectPath || change.documentId !== openDocumentId) {
        return
      }
      const action = decideExternalChange({ saving: savingRef.current, hasUnsavedChanges: hasUnsavedChangesRef.current })
      if (action === 'after-save') {
        reloadAfterSaveRef.current = true
      } else if (action === 'reload') {
        reloadForExternalChange()
      } else {
        onExternalChangeRef.current?.('kept-local')
      }
    })
  }, [openDocumentId, project.projectPath, reloadForExternalChange])

  const save = useCallback(
    async (mode: 'manual' | 'autosave'): Promise<boolean> => {
      if (!document) {
        return true
      }

      setSaveState('saving')
      setStatusMessage(t(locale, 'saving'))
      savingRef.current = true
      let saved = false
      const sentTitle = draftTitle
      const sentBody = draftBody

      try {
        const response = await window.pecie.invokeSafe('document:save', {
          projectPath: project.projectPath,
          documentId: document.documentId,
          title: sentTitle,
          body: sentBody,
          authorProfile,
          saveMode: mode
        })

        savedVersionsRef.current = [
          { title: sentTitle, body: sentBody },
          { title: response.document.title, body: response.document.body }
        ]
        setDocument(response.document)
        // Text typed while the save was running is newer than the saved copy: keep it, and the
        // autosave that follows records it.
        setDraftTitleState((current) => (current === sentTitle ? response.document.title : current))
        setDraftBodyState((current) => (current === sentBody ? response.document.body : current))
        if (response.document.body !== sentBody) setBodyRevision((current) => current + 1)
        onDocumentSavedRef.current?.(response.document)
        setSaveState('saved')
        setStatusMessage(
          t(locale, 'savedAt', {
            time: new Date(response.savedAt).toLocaleTimeString(locale, {
              hour: '2-digit',
              minute: '2-digit'
            })
          })
        )
        if (mode === 'manual') {
          onManualSavedRef.current?.()
        }
        saved = true
      } catch (error: unknown) {
        setSaveState('error')
        setStatusMessage(describeError(locale, error, 'saveError'))
        // A page deleted in the meantime has no text left to keep.
        if (error instanceof Error && readUserError(error.message)?.code === 'document-not-found') {
          savedVersionsRef.current = [{ title: sentTitle, body: sentBody }]
          return true
        }
      } finally {
        savingRef.current = false
      }

      // A plugin hook that ran during this save may have rewritten the document.
      if (reloadAfterSaveRef.current) {
        reloadAfterSaveRef.current = false
        if (saved) {
          reloadForExternalChange()
        } else {
          onExternalChangeRef.current?.('kept-local')
        }
      }
      return saved
    },
    [authorProfile, document, draftBody, draftTitle, locale, project.projectPath, reloadForExternalChange]
  )
  const saveNow = useCallback(
    (mode: 'manual' | 'autosave' = 'manual'): Promise<boolean> => {
      runningSaveRef.current = save(mode)
      return runningSaveRef.current
    },
    [save]
  )
  saveNowRef.current = saveNow

  useEffect(() => {
    if (!document) {
      return
    }

    const hasChanges = draftTitle !== document.title || draftBody !== document.body
    if (!hasChanges) {
      return
    }

    setSaveState('dirty')
    setStatusMessage(t(locale, 'unsavedChanges'))

    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current)
    }

    autosaveTimerRef.current = window.setTimeout(() => {
      void saveNow('autosave')
    }, 1200)

    return () => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current)
      }
    }
  }, [document, draftBody, draftTitle, locale, saveNow])

  useEffect(() => {
    function handleKeydown(event: KeyboardEvent): void {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saveNow('manual')
      }
    }

    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [saveNow])

  return {
    draftTitle,
    draftBody,
    documentId: document?.documentId ?? null,
    saveState,
    statusMessage,
    setDraftTitle: setDraftTitleState,
    setDraftBody: setDraftBodyState,
    replaceDraftBody,
    bodyRevision,
    saveNow
  }
}
