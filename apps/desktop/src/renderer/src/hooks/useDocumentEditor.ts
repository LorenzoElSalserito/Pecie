import { useCallback, useEffect, useRef, useState } from 'react'

import { readUserError, type AuthorProfile, type DocumentChangedEvent, type DocumentRecord, type SupportedLocale } from '@pecie/schemas'

import { t } from '../i18n'
import { describeError } from '../components/utils'
import type { LoadedProject, SaveState, VisibleBinderNode } from '../components/types'
import {
  decideExternalChange,
  externalChangeMessage,
  externalChangeOutcome,
  isSamePage,
  withChange,
  type ExternalChange,
  type ExternalChangeOutcome
} from './external-document-change'
import { pageBeingWritten, registerPendingText, savePendingText, withAddedText } from './pending-saves'

export function useDocumentEditor(
  locale: SupportedLocale,
  project: NonNullable<LoadedProject>,
  selectedNode: VisibleBinderNode | null,
  reloadToken: number,
  authorProfile: AuthorProfile,
  onDocumentSaved?: (document: DocumentRecord) => void,
  onManualSaved?: () => void,
  /** `otherPage` is the title of the page the change is about, when it is no longer the one on the screen. */
  onExternalChange?: (outcome: ExternalChangeOutcome, source: DocumentChangedEvent['source'], otherPage?: string) => void
): {
  draftTitle: string
  draftBody: string
  documentId: string | null
  saveState: SaveState
  statusMessage: string
  setDraftTitle: (value: string) => void
  setDraftBody: (value: string) => void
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
  const waitingChangeRef = useRef<ExternalChange | null>(null)
  const runningSavesRef = useRef(0)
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
  // A page written by a command is there too, but who wrote the added text is recorded only by the next save.
  const savedVersionsRef = useRef<{ title: string; body: string; unrecorded?: boolean }[]>([])
  /** The page those versions belong to. The answer of a save may come when another one has taken its place. */
  const shownDocumentIdRef = useRef<string | null>(null)
  const latestRef = useRef({ documentId: null as string | null, title: '', body: '' })
  latestRef.current = { documentId: document?.documentId ?? null, title: draftTitle, body: draftBody }
  const runningSaveRef = useRef<Promise<boolean>>(Promise.resolve(true))
  const saveNowRef = useRef<(mode?: 'manual' | 'autosave') => Promise<boolean>>(() => Promise.resolve(true))

  /** What is typed counts as unsaved at once, before React has drawn it. */
  const setDraftTitle = useCallback((title: string): void => {
    latestRef.current = { ...latestRef.current, title }
    setDraftTitleState(title)
  }, [])
  const setDraftBody = useCallback((body: string): void => {
    latestRef.current = { ...latestRef.current, body }
    setDraftBodyState(body)
  }, [])

  const isSaved = useCallback(
    ({ title, body }: { title: string; body: string }): boolean =>
      savedVersionsRef.current.some((saved) => !saved.unrecorded && saved.title === title && saved.body === body),
    []
  )
  const hasWaitingText = useCallback((): boolean => latestRef.current.documentId !== null && !isSaved(latestRef.current), [isSaved])

  /** Saves the text the autosave has not reached yet, after the save already running if there is one. */
  const saveWaitingText = useCallback(async (): Promise<boolean> => {
    await runningSaveRef.current
    while (hasWaitingText()) {
      if (!(await saveNowRef.current('autosave'))) return false
    }
    return true
  }, [hasWaitingText])

  // Leaving the editor never drops what was typed, nor a note on its way to the page.
  useEffect(() => {
    const unregister = registerPendingText(saveWaitingText, (written, projectPath) => {
      const saved = savedVersionsRef.current.at(-1)
      if (projectPath !== project.projectPath || shownDocumentIdRef.current !== written.documentId || !saved) return
      const add = (body: string): string => withAddedText(body, saved.body, written.body)
      savedVersionsRef.current = [{ title: written.title, body: written.body, unrecorded: true }]
      // A save may be waiting for this text, also when the editor is no longer on the screen.
      latestRef.current = { ...latestRef.current, body: add(latestRef.current.body) }
      setDraftBodyState(add)
      setBodyRevision((current) => current + 1)
    })
    return () => {
      void saveWaitingText().finally(unregister)
    }
  }, [project.projectPath, saveWaitingText])

  /** The writer went to another page while the save of this one waited: did it take the place of an assistant's text? */
  const tellAboutPageLeft = useCallback(
    async (change: ExternalChange): Promise<void> => {
      if (!(await saveWaitingText())) {
        // Not saved: the text is still on the screen, and the next save takes the place of the other.
        if (change.textChanged) onExternalChangeRef.current?.('kept-local', change.source)
        return
      }
      const written = savedVersionsRef.current
      const response = await window.pecie.invokeSafe('document:load', { projectPath: project.projectPath, documentId: change.documentId })
      const newText = !written.some((saved) => isSamePage(response.document, saved))
      const outcome = externalChangeOutcome(change, { newText, unsavedText: false })
      if (outcome === 'kept-local') onExternalChangeRef.current?.(outcome, change.source, response.document.title)
    },
    [project.projectPath, saveWaitingText]
  )

  useEffect(() => {
    let isActive = true
    const documentId = selectedNode?.documentId
    if (waitingChangeRef.current && waitingChangeRef.current.documentId !== documentId) {
      // A page deleted in the meantime has nothing left to tell.
      void tellAboutPageLeft(waitingChangeRef.current).catch(() => undefined)
      waitingChangeRef.current = null
      reloadAfterSaveRef.current = false
    }
    const change = waitingChangeRef.current

    const open = async (): Promise<void> => {
      // Another page takes the place of this one: first save what was typed here, and let a save already running end.
      // If that fails, the text stays on the screen with the reason.
      if (latestRef.current.documentId !== documentId && !(await saveWaitingText())) return
      if (!isActive) return

      if (!documentId) {
        savedVersionsRef.current = []
        shownDocumentIdRef.current = null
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
      // A view just closed may still be saving this page.
      await savePendingText(saveWaitingText)
      if (!isActive) return
      const before = latestRef.current
      try {
        const response = await window.pecie.invokeSafe('document:load', { projectPath: project.projectPath, documentId })
        if (!isActive) return
        if (waitingChangeRef.current === change) waitingChangeRef.current = null
        // Typed on the page before while this one was coming.
        if (latestRef.current.documentId !== documentId && hasWaitingText() && !(await saveWaitingText())) return
        if (!isActive) return
        // A change to the details of the page leaves the text as it is: nothing to tell the writer.
        const newText = latestRef.current.documentId !== documentId || !isSamePage(response.document, latestRef.current)
        const { title, body } = newText ? response.document : latestRef.current
        const typed = latestRef.current.title !== before.title || latestRef.current.body !== before.body
        const unsavedText = latestRef.current.documentId === documentId && (typed || hasWaitingText())
        const outcome = change && externalChangeOutcome(change, { newText, unsavedText })
        savedVersionsRef.current = [{ title, body }]
        shownDocumentIdRef.current = documentId
        setDocument({ ...response.document, body })
        if (newText && unsavedText) {
          // Not on the disk yet: it stays, and the autosave that follows records it.
          setSaveState('dirty')
          setStatusMessage(t(locale, 'unsavedChanges'))
          if (change && outcome) onExternalChangeRef.current?.(outcome, change.source)
          return
        }
        setDraftTitleState(title)
        setDraftBodyState(body)
        setBodyRevision((current) => current + 1)
        setSaveState('idle')
        setStatusMessage(t(locale, change && outcome ? externalChangeMessage(outcome, change.source) : 'documentLoaded'))
        if (change && outcome) onExternalChangeRef.current?.(outcome, change.source)
      } catch (error: unknown) {
        if (!isActive) return
        if (waitingChangeRef.current === change) waitingChangeRef.current = null
        setSaveState('error')
        setStatusMessage(describeError(locale, error, 'loadError'))
      }
    }
    void open()

    return () => {
      isActive = false
    }
  }, [externalReloadToken, hasWaitingText, locale, project.projectPath, reloadToken, saveWaitingText, selectedNode?.documentId, tellAboutPageLeft])

  const openDocumentId = document?.documentId ?? null
  const selectedDocumentId = selectedNode?.documentId ?? null
  useEffect(() => {
    if (!openDocumentId && !selectedDocumentId) {
      return
    }

    return window.pecie.onDocumentChanged((change) => {
      if (change.projectPath !== project.projectPath) {
        return
      }
      if (change.documentId !== openDocumentId) {
        // The page on its way to the screen may have been read just before this change.
        if (change.documentId === selectedDocumentId) setExternalReloadToken((current) => current + 1)
        return
      }
      const action = decideExternalChange({ saving: runningSavesRef.current > 0, hasUnsavedChanges: hasUnsavedChangesRef.current })
      if (action === 'keep-local') {
        if (change.textChanged) onExternalChangeRef.current?.('kept-local', change.source)
        return
      }
      const waiting = waitingChangeRef.current
      if (change.source === 'plugin' && waiting?.source === 'assistant' && waiting.textChanged && waiting.duringSave) {
        // A plugin writes after the save of the writer, which took the place of the assistant's text.
        onExternalChangeRef.current?.('kept-local', waiting.source)
        waitingChangeRef.current = null
      }
      waitingChangeRef.current = withChange(waitingChangeRef.current, change, action === 'after-save')
      if (action === 'after-save') reloadAfterSaveRef.current = true
      else setExternalReloadToken((current) => current + 1)
    })
  }, [openDocumentId, project.projectPath, selectedDocumentId])

  const save = useCallback(
    async (mode: 'manual' | 'autosave'): Promise<boolean> => {
      const { documentId, title: sentTitle, body: sentBody } = latestRef.current
      if (!document || documentId !== document.documentId) {
        return true
      }

      setSaveState('saving')
      setStatusMessage(t(locale, 'saving'))
      runningSavesRef.current += 1
      let saved = false

      try {
        const response = await window.pecie.invokeSafe('document:save', {
          projectPath: project.projectPath,
          documentId: document.documentId,
          title: sentTitle,
          body: sentBody,
          authorProfile,
          saveMode: mode
        })

        onDocumentSavedRef.current?.(response.document)
        if (mode === 'manual') {
          onManualSavedRef.current?.()
        }
        // The page on the screen is another one by now: it keeps its own text.
        if (shownDocumentIdRef.current !== document.documentId) return true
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
        setSaveState('saved')
        setStatusMessage(
          t(locale, 'savedAt', {
            time: new Date(response.savedAt).toLocaleTimeString(locale, {
              hour: '2-digit',
              minute: '2-digit'
            })
          })
        )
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
        runningSavesRef.current -= 1
      }

      // Something else may have rewritten the document during this save, such as a plugin hook or an assistant.
      if (reloadAfterSaveRef.current) {
        reloadAfterSaveRef.current = false
        const change = waitingChangeRef.current
        if (saved) {
          setExternalReloadToken((current) => current + 1)
        } else if (change) {
          waitingChangeRef.current = null
          if (change.textChanged) onExternalChangeRef.current?.('kept-local', change.source)
        }
      }
      return saved
    },
    [authorProfile, document, locale, project.projectPath]
  )
  const saveNow = useCallback(
    (mode: 'manual' | 'autosave' = 'manual'): Promise<boolean> => {
      const writing = pageBeingWritten()
      runningSaveRef.current = writing ? writing.then(() => save(mode)) : save(mode)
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
    setDraftTitle,
    setDraftBody,
    bodyRevision,
    saveNow
  }
}
