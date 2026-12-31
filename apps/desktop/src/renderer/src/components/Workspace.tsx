import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type {
  AttachmentRecord,
  DiffDocumentResponse,
  DocumentRecord,
  ImportAttachmentsResponse,
  PdfLibraryItem,
  ListTimelineResponse,
  ResearchLinkMap,
  ResearchNoteRecord,
  RestoreDocumentResponse
} from '@pecie/schemas'
import { countWords } from '@pecie/domain'
import { Button, Icon } from '@pecie/ui'

import { externalChangeMessage } from '../hooks/external-document-change'
import { useAssistantChanges } from '../hooks/useAssistantChanges'
import { useBinderSelection } from '../hooks/useBinderSelection'
import { t } from '../i18n'
import { savePendingText, writePage } from '../hooks/pending-saves'
import { useLeaving } from '../hooks/useLeaving'
import { BinderPanel } from './BinderPanel'
import { ContextPanel } from './ContextPanel'
import { CorkboardView } from './CorkboardView'
import { EditorSurface } from './EditorSurface'
import { ExpertToolsDialog } from './ExpertToolsDialog'
import { GlobalSearchDialog } from './GlobalSearchDialog'
import { HistoryDiffDialog } from './HistoryDiffDialog'
import { OutlinerView } from './OutlinerView'
import { ReferencePane } from './reference/ReferencePane'
import { ResearchView } from './ResearchView'
import { ResizeHandle } from './ResizeHandle'
import { ScriveningsView } from './ScriveningsView'
import { TimelineView } from './TimelineView'
import type { AbsorbSupportNode, PageMarkersSummary, WorkspaceDocumentSummary, WorkspaceProps, WorkspaceViewMode } from './types'
import { WorkspaceHeader } from './WorkspaceHeader'
import { computeBacklinks, describeError, flattenVisibleNodes, timelineEventLabel, wikiLinkTargets } from './utils'

const DEFAULT_BINDER_WIDTH = 280
const DEFAULT_CONTEXT_WIDTH = 300
/** Up to these widths a side panel is a drawer over the page (`workspace.css`). */
const BINDER_IS_DRAWER = '(max-width: 1023px)'
const CONTEXT_IS_DRAWER = '(max-width: 1279px)'
const MIN_PANEL_WIDTH = 200
const MAX_PANEL_WIDTH = 480
const DEFAULT_REFERENCE_WIDTH = 480
const MIN_REFERENCE_WIDTH = 320
const MAX_REFERENCE_WIDTH = 960

function clampReferenceWidth(width: number): number {
  return Math.max(MIN_REFERENCE_WIDTH, Math.min(MAX_REFERENCE_WIDTH, width))
}

const milestoneThresholds = [1000, 5000, 10000, 25000, 50000] as const

function getLayoutStorageKey(projectPath: string): string {
  return `pecie.workspaceLayout:${projectPath}`
}

export function Workspace({
  locale,
  project,
  authorProfile,
  appSettings,
  onSelectionChange,
  onProjectChange,
  onUpdateAppSettings,
  onManualDocumentSaved,
  onNotify,
  onOpenGuide,
  onBackToProjects,
  onManageProjects,
  onNewProject,
  onOpenProject,
  onOpenExport,
  onOpenShare,
  onOpenSettings
}: WorkspaceProps): React.JSX.Element {
  const { selectedId, selectedNode, setSelectedId, toggleFolder, visibleNodes } = useBinderSelection(project)
  const [editorSnapshot, setEditorSnapshot] = useState('')
  const [attachments, setAttachments] = useState<AttachmentRecord[]>([])
  const [attachmentsDirectoryPath, setAttachmentsDirectoryPath] = useState('')
  const [maxAttachmentSizeBytes, setMaxAttachmentSizeBytes] = useState(500 * 1024 * 1024)
  const [attachmentsLoading, setAttachmentsLoading] = useState(false)
  const [attachmentsBusy, setAttachmentsBusy] = useState(false)
  const [binderCollapsed, setBinderCollapsed] = useState(true)
  const [contextCollapsed, setContextCollapsed] = useState(true)
  const [preferences, setPreferences] = useState({ focusMode: false, typewriterMode: false })
  const [dirtyDocumentId, setDirtyDocumentId] = useState<string | null>(null)
  const [currentWordCount, setCurrentWordCount] = useState(0)
  const [pageMarkersSummary, setPageMarkersSummary] = useState<PageMarkersSummary | null>(null)
  const [celebratedMilestones, setCelebratedMilestones] = useState<string[]>([])
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false)
  const [ingestedDocumentId, setIngestedDocumentId] = useState<string | null>(null)
  const [binderWidth, setBinderWidth] = useState(DEFAULT_BINDER_WIDTH)
  const [contextWidth, setContextWidth] = useState(DEFAULT_CONTEXT_WIDTH)
  const [referenceWidth, setReferenceWidth] = useState(DEFAULT_REFERENCE_WIDTH)
  /** Attachment open in the reference panel beside the main view. */
  const [referenceAttachment, setReferenceAttachment] = useState<AttachmentRecord | null>(null)
  const [timeline, setTimeline] = useState<ListTimelineResponse | null>(null)
  const [timelineLoading, setTimelineLoading] = useState(false)
  const [researchNotes, setResearchNotes] = useState<ResearchNoteRecord[]>([])
  const [researchPdfLibrary, setResearchPdfLibrary] = useState<PdfLibraryItem[]>([])
  const [researchGraph, setResearchGraph] = useState<ResearchLinkMap | null>(null)
  const [selectedResearchNoteId, setSelectedResearchNoteId] = useState<string | null>(null)
  const [selectedResearchPdfId, setSelectedResearchPdfId] = useState<string | null>(null)
  const [editorReloadToken, setEditorReloadToken] = useState(0)
  const [expertToolsOpen, setExpertToolsOpen] = useState(false)
  const [externalImages, setExternalImages] = useState<{ importable: number; dismissed: boolean; busy: boolean } | null>(null)
  const [historyDialogState, setHistoryDialogState] = useState<{
    mode: 'diff' | 'restore'
    title: string
    subtitle?: string
    sourceTimelineEventId?: string
    diff: DiffDocumentResponse | RestoreDocumentResponse['preview']
  } | null>(null)
  const [historyDialogBusy, setHistoryDialogBusy] = useState(false)
  const [workspaceView, setWorkspaceView] = useState<WorkspaceViewMode>('editor')
  const [documentSummaries, setDocumentSummaries] = useState<WorkspaceDocumentSummary[]>([])
  const [editorSelectionRange, setEditorSelectionRange] = useState<{ startOffset: number; endOffset: number } | null>(null)

  // Briefly marks the document that just absorbed a note, so the binder and the editor can show it.
  const highlightIngestedDocument = (documentId: string): void => {
    setIngestedDocumentId(documentId)
    window.setTimeout(() => setIngestedDocumentId((current) => (current === documentId ? null : current)), 1800)
  }

  useEffect(() => {
    if (!preferences.focusMode) {
      return
    }
    // Escape leaves focus mode unless something else used it first (a dialog, Monaco's find or suggest box).
    const handleKeydown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return
      }
      setPreferences((current) => ({ ...current, focusMode: false }))
    }
    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [preferences.focusMode])

  useEffect(() => {
    setEditorSnapshot('')
    setAttachments([])
    setAttachmentsDirectoryPath('')
    setPreferences({ focusMode: false, typewriterMode: false })
    setDirtyDocumentId(null)
    setCurrentWordCount(0)
    setPageMarkersSummary(null)
    setIngestedDocumentId(null)
    setTimeline(null)
    setResearchNotes([])
    setResearchPdfLibrary([])
    setResearchGraph(null)
    setSelectedResearchNoteId(null)
    setSelectedResearchPdfId(null)
    setWorkspaceView('editor')
    setDocumentSummaries([])
    setEditorSelectionRange(null)
  }, [project.projectPath])

  useEffect(() => {
    const layoutKey = getLayoutStorageKey(project.projectPath)
    const storedLayout = window.localStorage.getItem(layoutKey)

    setReferenceAttachment(null)

    if (!storedLayout) {
      setBinderCollapsed(true)
      setContextCollapsed(true)
      setBinderWidth(DEFAULT_BINDER_WIDTH)
      setContextWidth(DEFAULT_CONTEXT_WIDTH)
      setReferenceWidth(DEFAULT_REFERENCE_WIDTH)
      return
    }

    try {
      const parsedLayout = JSON.parse(storedLayout) as {
        binderCollapsed?: boolean
        contextCollapsed?: boolean
        binderWidth?: number
        contextWidth?: number
        referenceWidth?: number
      }

      setBinderCollapsed(parsedLayout.binderCollapsed ?? true)
      setContextCollapsed(parsedLayout.contextCollapsed ?? true)
      setBinderWidth(
        typeof parsedLayout.binderWidth === 'number'
          ? Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, parsedLayout.binderWidth))
          : DEFAULT_BINDER_WIDTH
      )
      setContextWidth(
        typeof parsedLayout.contextWidth === 'number'
          ? Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, parsedLayout.contextWidth))
          : DEFAULT_CONTEXT_WIDTH
      )
      setReferenceWidth(
        typeof parsedLayout.referenceWidth === 'number' ? clampReferenceWidth(parsedLayout.referenceWidth) : DEFAULT_REFERENCE_WIDTH
      )
    } catch {
      window.localStorage.removeItem(layoutKey)
      setBinderCollapsed(true)
      setContextCollapsed(true)
      setBinderWidth(DEFAULT_BINDER_WIDTH)
      setContextWidth(DEFAULT_CONTEXT_WIDTH)
      setReferenceWidth(DEFAULT_REFERENCE_WIDTH)
    }
  }, [project.projectPath])

  useEffect(() => {
    window.localStorage.setItem(
      getLayoutStorageKey(project.projectPath),
      JSON.stringify({
        binderCollapsed,
        contextCollapsed,
        binderWidth,
        contextWidth,
        referenceWidth
      })
    )
  }, [binderCollapsed, binderWidth, contextCollapsed, contextWidth, project.projectPath, referenceWidth])

  useEffect(() => {
    if (!selectedNode?.documentId) {
      return
    }
    const milestone = [...milestoneThresholds].reverse().find((threshold) => currentWordCount >= threshold)
    if (!milestone) {
      return
    }
    const milestoneKey = `${selectedNode.documentId}:${milestone}`
    if (celebratedMilestones.includes(milestoneKey)) {
      return
    }
    setCelebratedMilestones((current) => [...current, milestoneKey])
    onNotify(
      t(locale, 'toastMilestoneReached', {
        count: milestone.toLocaleString(locale),
        document: selectedNode.title
      }),
      'info'
    )
  }, [celebratedMilestones, currentWordCount, locale, onNotify, selectedNode?.documentId, selectedNode?.title])

  useEffect(() => {
    onSelectionChange(selectedNode)
  }, [onSelectionChange, selectedNode])

  // Each list or import bumps this; an answer from an older request is dropped, so a slow first
  // listing cannot wipe out files imported while it was still running.
  const attachmentsRequestRef = useRef(0)

  const refreshAttachments = useCallback(async () => {
    const request = ++attachmentsRequestRef.current
    setAttachmentsLoading(true)
    try {
      const response = await window.pecie.invokeSafe('attachment:list', { projectPath: project.projectPath })
      if (request !== attachmentsRequestRef.current) return
      setAttachments(response.items)
      setAttachmentsDirectoryPath(response.attachmentsDirectoryPath)
      setMaxAttachmentSizeBytes(response.maxFileSizeBytes)
    } finally {
      setAttachmentsLoading(false)
    }
  }, [project.projectPath])

  useEffect(() => {
    void refreshAttachments()
  }, [refreshAttachments])

  const refreshTimeline = useCallback(async () => {
    setTimelineLoading(true)
    try {
      const response = await window.pecie.invokeSafe('history:listTimeline', {
        projectPath: project.projectPath
      })
      setTimeline(response)
    } finally {
      setTimelineLoading(false)
    }
  }, [project.projectPath])

  useEffect(() => {
    void refreshTimeline()
  }, [refreshTimeline])

  const refreshResearchNotes = useCallback(async () => {
    const response = await window.pecie.invokeSafe('research:listNotes', {
      projectPath: project.projectPath
    })
    setResearchNotes(response.notes)
    setSelectedResearchNoteId((current) => current ?? response.notes[0]?.id ?? null)
  }, [project.projectPath])

  const refreshResearchPdfLibrary = useCallback(async () => {
    const response = await window.pecie.invokeSafe('research:listPdfLibrary', {
      projectPath: project.projectPath
    })
    setResearchPdfLibrary(response.library.items)
    setSelectedResearchPdfId((current) => current ?? response.library.items[0]?.id ?? null)
  }, [project.projectPath])

  const refreshResearchGraph = useCallback(async () => {
    const response = await window.pecie.invokeSafe('research:getGraph', {
      projectPath: project.projectPath
    })
    setResearchGraph(response.graph)
  }, [project.projectPath])

  useEffect(() => {
    void refreshResearchNotes()
    void refreshResearchPdfLibrary()
    void refreshResearchGraph()
  }, [refreshResearchGraph, refreshResearchNotes, refreshResearchPdfLibrary])

  const refreshDocumentSummaries = useCallback(async () => {
    const { documents } = await window.pecie.invokeSafe('project:loadDocuments', { projectPath: project.projectPath })
    setDocumentSummaries(
      documents.map(({ binderNodeId, documentId, title, path, frontmatter, body }) => ({
        nodeId: binderNodeId,
        documentId,
        title,
        path,
        status: typeof frontmatter.status === 'string' ? frontmatter.status : 'draft',
        tags: Array.isArray(frontmatter.tags) ? frontmatter.tags.filter((tag): tag is string => typeof tag === 'string') : [],
        summary: typeof frontmatter.summary === 'string' ? frontmatter.summary : '',
        includeInExport: typeof frontmatter.includeInExport === 'boolean' ? frontmatter.includeInExport : true,
        updatedAt: typeof frontmatter.updatedAt === 'string' ? frontmatter.updatedAt : '',
        wordCount: countWords(body),
        body
      }))
    )
    // A page added or moved is a new list of pages.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.binder.nodes, project.projectPath])

  useEffect(() => {
    void refreshDocumentSummaries()
  }, [refreshDocumentSummaries])

  const openRef = useRef(true)
  useEffect(() => {
    openRef.current = true
    return () => {
      openRef.current = false
    }
  }, [])

  useAssistantChanges(project.projectPath, ({ binder, project: metadata }) => {
    if (!openRef.current) return
    onProjectChange({ ...project, binder, project: metadata })
    void refreshTimeline()
    void refreshResearchNotes()
  })

  // A save or a command may end after other changes to the project: they stay.
  const projectRef = useRef(project)
  projectRef.current = project
  const handleDocumentSaved = useCallback(
    (document: DocumentRecord) => {
      // The last save may end after the project was closed: it must not open it again.
      if (!openRef.current) return
      const latest = projectRef.current
      onProjectChange({
        ...latest,
        binder: {
          ...latest.binder,
          nodes: latest.binder.nodes.map((node) => (node.documentId === document.documentId ? { ...node, title: document.title } : node))
        }
      })
      setDocumentSummaries((current) =>
        current.map((item) =>
          item.documentId === document.documentId
            ? {
                ...item,
                title: document.title,
                path: document.path,
                status: typeof document.frontmatter.status === 'string' ? document.frontmatter.status : item.status,
                tags: Array.isArray(document.frontmatter.tags)
                  ? document.frontmatter.tags.filter((tag): tag is string => typeof tag === 'string')
                  : item.tags,
                summary: typeof document.frontmatter.summary === 'string' ? document.frontmatter.summary : item.summary,
                includeInExport:
                  typeof document.frontmatter.includeInExport === 'boolean'
                    ? document.frontmatter.includeInExport
                    : item.includeInExport,
                updatedAt: typeof document.frontmatter.updatedAt === 'string' ? document.frontmatter.updatedAt : item.updatedAt,
                wordCount: countWords(document.body),
                body: document.body
              }
            : item
        )
      )
    },
    [onProjectChange]
  )

  const writingHubNodes = useMemo(
    () => project.binder.nodes.filter((node) => node.type === 'document' && typeof node.path === 'string' && node.path.startsWith('research/notes/')),
    [project.binder.nodes]
  )

  const binderOrderedDocuments = useMemo(() => {
    const folderIds = new Set(project.binder.nodes.filter((node) => node.type === 'folder').map((node) => node.id))
    const summaries = new Map(documentSummaries.map((item) => [item.nodeId, item]))
    return flattenVisibleNodes(project.binder.nodes, project.binder.rootId, folderIds).flatMap((node) => {
      const summary = summaries.get(node.id)
      return summary ? [{ ...summary, depth: node.depth }] : []
    })
  }, [documentSummaries, project.binder.nodes, project.binder.rootId])

  // Pages that show images from folders outside the project lose them when the project moves.
  useEffect(() => {
    let active = true
    setExternalImages(null)
    void window.pecie
      .invokeSafe('media:normalizeExternalImages', { projectPath: project.projectPath, dryRun: true })
      .then((response) => {
        if (active && response.importable > 0) setExternalImages({ importable: response.importable, dismissed: false, busy: false })
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [project.projectPath])

  const bringExternalImagesIn = useCallback(async () => {
    setExternalImages((current) => (current ? { ...current, busy: true } : current))
    try {
      const response = await window.pecie.invokeSafe('media:normalizeExternalImages', { projectPath: project.projectPath, dryRun: false })
      setExternalImages(null)
      setEditorReloadToken((current) => current + 1)
      void refreshDocumentSummaries()
      onNotify(t(locale, 'externalImagesDone', { count: String(response.imported) }), 'success')
      if (response.unresolved.length > 0) {
        onNotify(t(locale, 'externalImagesUnresolved', { count: String(response.unresolved.length) }), 'info')
      }
    } catch {
      setExternalImages((current) => (current ? { ...current, busy: false } : current))
      onNotify(t(locale, 'externalImagesFailed'), 'error')
    }
  }, [locale, onNotify, project.projectPath, refreshDocumentSummaries])

  /** A source opened from a drawer would stay under it. */
  const openReference = useCallback((attachment: AttachmentRecord) => {
    setReferenceAttachment(attachment)
    if (window.matchMedia(BINDER_IS_DRAWER).matches) setBinderCollapsed(true)
    if (window.matchMedia(CONTEXT_IS_DRAWER).matches) setContextCollapsed(true)
  }, [])

  // Two drawers together would hide the page, so opening one closes the other.
  const toggleBinder = (): void => {
    if (binderCollapsed && window.matchMedia(BINDER_IS_DRAWER).matches) setContextCollapsed(true)
    setBinderCollapsed(!binderCollapsed)
  }
  const toggleContext = (): void => {
    if (contextCollapsed && window.matchMedia(BINDER_IS_DRAWER).matches) setBinderCollapsed(true)
    setContextCollapsed(!contextCollapsed)
  }

  /** Another view reads the pages from the disk: the words typed in this one must be there first. */
  const leaveView = useLeaving(locale, onNotify, 'pendingTextNotSavedOnLeave')
  const changeView = useCallback(
    async (view: WorkspaceViewMode, nodeId?: string): Promise<void> => {
      if (!(await leaveView())) return
      if (nodeId) setSelectedId(nodeId)
      setWorkspaceView(view)
    },
    [leaveView, setSelectedId]
  )
  const openNodeInEditor = useCallback((nodeId: string) => void changeView('editor', nodeId), [changeView])

  const showExternalImagesNotice = Boolean(externalImages && !externalImages.dismissed && !preferences.focusMode)

  const searchMilestones = useMemo(
    () =>
      (timeline?.snapshot.events ?? [])
        .filter((event) => event.kind === 'milestone')
        .map((event) => ({ id: event.timelineEventId, label: timelineEventLabel(locale, event.label), createdAt: event.createdAt })),
    [locale, timeline]
  )

  const backlinks = useMemo(
    () =>
      selectedNode?.type === 'document' && selectedNode.documentId
        ? computeBacklinks(
            { documentId: selectedNode.documentId, title: selectedNode.title },
            documentSummaries,
            researchGraph?.links ?? [],
            researchNotes
          )
        : null,
    [documentSummaries, researchGraph, researchNotes, selectedNode]
  )

  /** Pages outside the given nodes whose text links into them: those links stop working on deletion. */
  const countIncomingTextLinks = useCallback(
    (nodeIds: Set<string>) => {
      const titles = new Set(
        documentSummaries.filter((item) => nodeIds.has(item.nodeId)).map((item) => item.title.trim().toLocaleLowerCase())
      )
      return documentSummaries.filter(
        (item) => !nodeIds.has(item.nodeId) && [...wikiLinkTargets(item.body)].some((target) => titles.has(target))
      ).length
    },
    [documentSummaries]
  )

  const handleSaveScriveningsDocument = useCallback(
    async (documentId: string, body: string) => {
      const current = documentSummaries.find((item) => item.documentId === documentId)
      const response = await window.pecie.invokeSafe('document:save', {
        projectPath: project.projectPath,
        documentId,
        title: current?.title ?? '',
        body,
        authorProfile,
        saveMode: 'manual'
      })
      handleDocumentSaved(response.document)
    },
    [authorProfile, documentSummaries, handleDocumentSaved, project.projectPath]
  )

  const scriveningsDocuments = useMemo(() => {
    if (!selectedNode) {
      return documentSummaries
    }
    if (selectedNode.type === 'document') {
      return documentSummaries.filter((item) => item.nodeId === selectedNode.id)
    }
    const descendantIds = new Set<string>()
    const queue = [...(selectedNode.children ?? [])]
    while (queue.length > 0) {
      const nextId = queue.shift()
      if (!nextId) continue
      descendantIds.add(nextId)
      const nextNode = project.binder.nodes.find((node) => node.id === nextId)
      if (nextNode?.children) {
        queue.push(...nextNode.children)
      }
    }
    return documentSummaries.filter((item) => descendantIds.has(item.nodeId))
  }, [documentSummaries, project.binder.nodes, selectedNode])

  const handleOpenPreviousVersionDiff = useCallback(async () => {
    if (!selectedNode?.documentId) {
      return
    }
    const diff = await window.pecie.invokeSafe('history:diffDocument', {
      projectPath: project.projectPath,
      documentId: selectedNode.documentId,
      baseline: { kind: 'previous-version' }
    })
    setHistoryDialogState({
      mode: 'diff',
      title: t(locale, 'comparePreviousVersion'),
      subtitle: selectedNode.title,
      sourceTimelineEventId: undefined,
      diff
    })
  }, [locale, project.projectPath, selectedNode])

  const handleOpenTimelineDiff = useCallback(
    async (timelineEventId: string, kind: 'checkpoint' | 'milestone' | 'restore') => {
      if (!selectedNode?.documentId) {
        return
      }
      const diff = await window.pecie.invokeSafe('history:diffDocument', {
        projectPath: project.projectPath,
        documentId: selectedNode.documentId,
        baseline: { kind, timelineEventId }
      })
      setHistoryDialogState({
        mode: 'diff',
        title: t(locale, 'compareWithHistoricalVersion'),
        subtitle: selectedNode.title,
        sourceTimelineEventId: timelineEventId,
        diff
      })
    },
    [locale, project.projectPath, selectedNode]
  )

  /** History works on the project's files: the last words typed must be there first. */
  const requireSavedText = useCallback(async (): Promise<boolean> => {
    const saved = await savePendingText()
    if (!saved) onNotify(t(locale, 'pendingTextNotSaved'), 'error')
    return saved
  }, [locale, onNotify])

  /** Joins a note to a page on the disk and hands the page to the editors that show it. */
  const joinNote: AbsorbSupportNode = async (note) => {
    if (!(await requireSavedText())) return null
    try {
      const response = await writePage(project.projectPath, () => window.pecie.invokeSafe('binder:absorb-node', { projectPath: project.projectPath, ...note }))
      if (!openRef.current) return null
      onProjectChange({ ...projectRef.current, binder: response.binder })
      highlightIngestedDocument(note.targetDocumentId)
      void refreshResearchGraph()
      onNotify(t(locale, 'noteMergedIntoDocument'), 'success')
      return response
    } catch (error) {
      onNotify(describeError(locale, error, 'noteMergeFailed'), 'error')
      return null
    }
  }

  const handleOpenRestorePreview = useCallback(
    async (timelineEventId: string) => {
      if (!selectedNode?.documentId || !(await requireSavedText())) {
        return
      }
      const response = await window.pecie.invokeSafe('history:restoreDocument', {
        projectPath: project.projectPath,
        documentId: selectedNode.documentId,
        sourceTimelineEventId: timelineEventId,
        mode: 'preview',
        authorProfile
      })
      setHistoryDialogState({
        mode: 'restore',
        title: t(locale, 'restoreDocumentTitle'),
        subtitle: selectedNode.title,
        sourceTimelineEventId: timelineEventId,
        diff: response.preview
      })
    },
    [authorProfile, locale, project.projectPath, requireSavedText, selectedNode]
  )

  const handleCreateMilestone = useCallback(
    async ({ label, noteMarkdown }: { label: string; noteMarkdown?: string }) => {
      if (!(await requireSavedText())) return false
      try {
        await window.pecie.invokeSafe('history:createMilestone', {
          projectPath: project.projectPath,
          label,
          noteMarkdown,
          authorProfile
        })
      } catch (error) {
        onNotify(describeError(locale, error, 'timelineMilestoneFailed'), 'error')
        return false
      }
      await refreshTimeline()
      await refreshDocumentSummaries()
      onNotify(t(locale, 'timelineMilestoneCreated'), 'success')
      return true
    },
    [authorProfile, locale, onNotify, project.projectPath, refreshDocumentSummaries, refreshTimeline, requireSavedText]
  )

  const handleRepairTimeline = useCallback(async () => {
    await window.pecie.invokeSafe('history:repairTimeline', {
      projectPath: project.projectPath
    })
    await refreshTimeline()
    await refreshDocumentSummaries()
    onNotify(t(locale, 'timelineRepaired'), 'info')
  }, [locale, onNotify, project.projectPath, refreshDocumentSummaries, refreshTimeline])

  const handleDefaultCitationProfileChange = useCallback(
    (profileId: string) => {
      onProjectChange({
        ...project,
        project: {
          ...project.project,
          defaultCitationProfileId: profileId
        }
      })
    },
    [onProjectChange, project]
  )

  const importAttachments = useCallback(
    async (paths?: string[]) => {
      const pickedPaths =
        paths && paths.length > 0
          ? paths
          : (
              await window.pecie.invokeSafe('path:pickFiles', {
                defaultPath: attachmentsDirectoryPath || project.projectPath,
                allowMultiple: true
              })
            ).paths

      if (pickedPaths.length === 0) return
      setAttachmentsBusy(true)
      const request = ++attachmentsRequestRef.current
      try {
        const response: ImportAttachmentsResponse = await window.pecie.invokeSafe('attachment:import', {
          projectPath: project.projectPath,
          sourcePaths: pickedPaths
        })
        if (request === attachmentsRequestRef.current) {
          setAttachments(response.items)
          setAttachmentsDirectoryPath(response.attachmentsDirectoryPath)
          setMaxAttachmentSizeBytes(response.maxFileSizeBytes)
        }
        if (response.imported.length > 0) onNotify(t(locale, 'attachmentsImported', { count: String(response.imported.length) }))
        if (response.skipped.length > 0) onNotify(t(locale, 'attachmentsSkipped', { count: String(response.skipped.length) }), 'info')
      } finally {
        setAttachmentsBusy(false)
      }
    },
    [attachmentsDirectoryPath, locale, onNotify, project.projectPath]
  )

  const showReference = Boolean(referenceAttachment) && !preferences.focusMode

  return (
    <main className={`workspace-shell${showExternalImagesNotice ? ' workspace-shell--notice' : ''}`}>
      <GlobalSearchDialog
        documents={documentSummaries}
        locale={locale}
        milestones={searchMilestones}
        onClose={() => setIsGlobalSearchOpen(false)}
        onOpenAttachment={(relativePath) => {
          const attachment = attachments.find((entry) => entry.relativePath === relativePath)
          if (attachment) {
            openReference(attachment)
          }
          setIsGlobalSearchOpen(false)
        }}
        onOpenDocument={(documentId) => {
          const matchingNode = project.binder.nodes.find((node) => node.documentId === documentId)
          if (matchingNode) setSelectedId(matchingNode.id)
          setIsGlobalSearchOpen(false)
        }}
        open={isGlobalSearchOpen}
        projectPath={project.projectPath}
      />
      <HistoryDiffDialog
        busy={historyDialogBusy}
        canRestore={historyDialogState?.mode === 'restore'}
        diff={historyDialogState?.diff ?? null}
        locale={locale}
        onClose={() => setHistoryDialogState(null)}
        onRestore={
          historyDialogState?.mode === 'restore' && historyDialogState.sourceTimelineEventId && selectedNode?.documentId
            ? async () => {
                const documentId = selectedNode.documentId
                const sourceTimelineEventId = historyDialogState.sourceTimelineEventId
                setHistoryDialogBusy(true)
                try {
                  if (!(await requireSavedText())) return
                  const response = await window.pecie.invokeSafe('history:restoreDocument', {
                    projectPath: project.projectPath,
                    documentId: documentId!,
                    sourceTimelineEventId: sourceTimelineEventId!,
                    mode: 'apply',
                    authorProfile
                  })
                  if (response.restoredDocument) {
                    handleDocumentSaved(response.restoredDocument)
                  }
                  setEditorReloadToken((current) => current + 1)
                  await refreshTimeline()
                  setHistoryDialogState(null)
                  onNotify(t(locale, 'documentRestoredFromHistory'), 'success')
                } finally {
                  setHistoryDialogBusy(false)
                }
              }
            : undefined
        }
        onRestoreSelection={
          historyDialogState?.mode === 'diff' && selectedNode?.documentId && historyDialogState.sourceTimelineEventId
            ? async (selection) => {
                if (!editorSelectionRange) {
                  return
                }
                setHistoryDialogBusy(true)
                try {
                  if (!(await requireSavedText())) return
                  const response = await window.pecie.invokeSafe('history:restoreSelection', {
                    projectPath: project.projectPath,
                    documentId: selectedNode.documentId!,
                    sourceTimelineEventId: historyDialogState.sourceTimelineEventId!,
                    sourceSelection: selection,
                    insertAt:
                      editorSelectionRange.endOffset > editorSelectionRange.startOffset
                        ? {
                            kind: 'replace-selection',
                            startOffset: editorSelectionRange.startOffset,
                            endOffset: editorSelectionRange.endOffset
                          }
                        : {
                            kind: 'cursor',
                            offset: editorSelectionRange.startOffset
                          },
                    authorProfile
                  })
                  handleDocumentSaved(response.restoredDocument)
                  setEditorReloadToken((current) => current + 1)
                  await refreshTimeline()
                  await refreshDocumentSummaries()
                  setHistoryDialogState(null)
                  onNotify(t(locale, 'selectionRestoredFromHistory'), 'success')
                } finally {
                  setHistoryDialogBusy(false)
                }
              }
            : undefined
        }
        open={Boolean(historyDialogState)}
        subtitle={historyDialogState?.subtitle}
        title={historyDialogState?.title ?? ''}
      />
      <ExpertToolsDialog
        authorProfile={authorProfile}
        locale={locale}
        onClose={() => setExpertToolsOpen(false)}
        onProjectReset={async () => {
          // The reset can change any file, the structure included: load the project again.
          const reopened = await window.pecie.invokeSafe('project:open', { projectPath: project.projectPath })
          onProjectChange(reopened)
          setEditorReloadToken((current) => current + 1)
          await refreshTimeline()
          await refreshDocumentSummaries()
          onNotify(t(locale, 'expertResetDone'), 'success')
        }}
        open={expertToolsOpen}
        project={{ projectPath: project.projectPath, title: project.manifest.title }}
      />
      <WorkspaceHeader
        binderCollapsed={binderCollapsed}
        contextCollapsed={contextCollapsed}
        hasUnsavedChanges={dirtyDocumentId !== null}
        locale={locale}
        onBackToProjects={onBackToProjects}
        onManageProjects={onManageProjects}
        onNewProject={onNewProject}
        onOpenExport={onOpenExport}
        onOpenGuide={onOpenGuide}
        onOpenProject={onOpenProject}
        onOpenShare={onOpenShare}
        onOpenSettings={onOpenSettings}
        onOpenExpertTools={appSettings.expertModeEnabled ? () => setExpertToolsOpen(true) : undefined}
        onChangeWorkspaceView={(view) => void changeView(view)}
        onSelectNode={setSelectedId}
        onToggleBinder={toggleBinder}
        onToggleContext={toggleContext}
        project={project}
        selectedNode={selectedNode}
        workspaceView={workspaceView}
      />
      {externalImages && showExternalImagesNotice ? (
        <div className="workspace-notice" role="status">
          <Icon name="image" />
          <p>{t(locale, 'externalImagesNotice', { count: String(externalImages.importable) })}</p>
          <Button
            disabled={externalImages.busy || dirtyDocumentId !== null}
            onClick={() => void bringExternalImagesIn()}
            size="sm"
            title={dirtyDocumentId !== null ? t(locale, 'externalImagesSaveFirst') : undefined}
            variant="secondary"
          >
            {t(locale, 'externalImagesAction')}
          </Button>
          <Button onClick={() => setExternalImages((current) => (current ? { ...current, dismissed: true } : current))} size="sm" variant="ghost">
            {t(locale, 'externalImagesLater')}
          </Button>
        </div>
      ) : null}
      <div
        className={`workspace-grid${preferences.focusMode ? ' workspace-grid--focus' : ''}${binderCollapsed ? ' workspace-grid--binder-collapsed' : ''}${contextCollapsed ? ' workspace-grid--context-collapsed' : ''}`}
        style={!preferences.focusMode ? { '--binder-width': `${binderWidth}px`, '--context-width': `${contextWidth}px` } as React.CSSProperties : undefined}
      >
        {preferences.focusMode ? null : (
        <BinderPanel
          attachments={attachments}
          attachmentsBusy={attachmentsBusy}
          attachmentsLoading={attachmentsLoading}
          dirtyDocumentId={dirtyDocumentId}
          collapsed={binderCollapsed}
          locale={locale}
          onAbsorbSupportNode={joinNote}
          countIncomingTextLinks={countIncomingTextLinks}
          onBinderChange={(binder) => {
            onProjectChange({ ...project, binder })
            void refreshResearchGraph()
          }}
          onImportAttachments={importAttachments}
          onOpenAttachment={openReference}
          onOpenGlobalSearch={() => setIsGlobalSearchOpen(true)}
          onToggleCollapsed={toggleBinder}
          project={project}
          projectTitle={project.manifest.title}
          selectedId={selectedId}
          selectedNode={selectedNode}
          setSelectedId={setSelectedId}
          toggleFolder={toggleFolder}
          visibleNodes={visibleNodes}
        />
        )}
        {!binderCollapsed && !preferences.focusMode ? (
          <ResizeHandle
            side="left"
            onResize={(delta) => setBinderWidth((w) => Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, w + delta)))}
            onResizeEnd={() => undefined}
          />
        ) : null}
        <div
          className={`workspace-main${showReference ? ' workspace-main--with-reference' : ''}`}
          style={showReference ? ({ '--reference-width': `${referenceWidth}px` } as React.CSSProperties) : undefined}
        >
        {workspaceView === 'editor' ? (
          <EditorSurface
            appSettings={appSettings}
            authorProfile={authorProfile}
            ingestedDocumentId={ingestedDocumentId}
            locale={locale}
            onImportAttachments={importAttachments}
            onAbsorbSupportNode={joinNote}
            onBodySnapshot={setEditorSnapshot}
            onDocumentSaved={handleDocumentSaved}
            onManualSaved={() => {
              onManualDocumentSaved()
              void refreshTimeline()
              void refreshDocumentSummaries()
            }}
            onExternalDocumentChange={(outcome, source, otherPage) => {
              const message = t(locale, externalChangeMessage(outcome, source))
              onNotify(otherPage ? `${otherPage}: ${message}` : message, 'info')
              void refreshDocumentSummaries()
            }}
            onPreferencesChange={setPreferences}
            onPageMarkersSummaryChange={setPageMarkersSummary}
            onOpenNode={openNodeInEditor}
            onUpdateAppSettings={onUpdateAppSettings}
            reloadToken={editorReloadToken}
            onSaveStateChange={(saveState, documentId) => setDirtyDocumentId(saveState === 'dirty' ? documentId : null)}
            onSelectionRangeChange={setEditorSelectionRange}
            onWordCountChange={(wordCount) => setCurrentWordCount(wordCount)}
            preferences={preferences}
            project={project}
            selectedNode={selectedNode}
          />
        ) : workspaceView === 'timeline' ? (
          <TimelineView
            locale={locale}
            onCreateMilestone={handleCreateMilestone}
            onOpenPreviousVersionDiff={handleOpenPreviousVersionDiff}
            onOpenRestorePreview={handleOpenRestorePreview}
            onOpenTimelineDiff={handleOpenTimelineDiff}
            onRepairTimeline={handleRepairTimeline}
            selectedNode={selectedNode}
            timeline={timeline}
            timelineLoading={timelineLoading}
          />
        ) : workspaceView === 'research' ? (
          <ResearchView
            binderDocuments={documentSummaries}
            graph={researchGraph}
            locale={locale}
            notes={researchNotes}
            onCreateLink={async (payload) => {
              const response = await window.pecie.invokeSafe('research:createLink', {
                projectPath: project.projectPath,
                ...payload
              })
              setResearchGraph(response.graph)
              onNotify(t(locale, 'researchLinkCreated'), 'success')
            }}
            onCreateNote={async (payload) => {
              const response = await window.pecie.invokeSafe('research:createNote', {
                projectPath: project.projectPath,
                ...payload
              })
              setResearchNotes((current) => [response.note, ...current])
              setSelectedResearchNoteId(response.note.id)
              onNotify(t(locale, 'researchNoteCreated'), 'success')
            }}
            onImportPdf={async (sourcePaths) => {
              const pickedPaths = sourcePaths && sourcePaths.length > 0
                ? sourcePaths
                : (
                    await window.pecie.invokeSafe('path:pickFiles', {
                      defaultPath: project.projectPath,
                      allowMultiple: true
                    })
                  ).paths
              if (pickedPaths.length === 0) {
                return
              }
              const response = await window.pecie.invokeSafe('research:importPdf', {
                projectPath: project.projectPath,
                sourcePaths: pickedPaths
              })
              setResearchPdfLibrary(response.library.items)
              setSelectedResearchPdfId(response.imported[0]?.id ?? null)
              onNotify(
                response.imported.length > 0
                  ? t(locale, 'researchPdfImported', { count: String(response.imported.length) })
                  : t(locale, 'researchPdfImportSkipped', { count: String(response.skipped.length) }),
                response.imported.length > 0 ? 'success' : 'info'
              )
            }}
            onSelectNote={setSelectedResearchNoteId}
            onSelectPdf={setSelectedResearchPdfId}
            pdfItems={researchPdfLibrary}
            projectPath={project.projectPath}
            selectedBinderDocumentId={selectedNode?.documentId ?? null}
            selectedNoteId={selectedResearchNoteId}
            selectedPdfId={selectedResearchPdfId}
          />
        ) : workspaceView === 'outliner' ? (
          <OutlinerView
            documents={documentSummaries}
            locale={locale}
            onOpenNode={openNodeInEditor}
            onSelectNode={(nodeId) => {
              setSelectedId(nodeId)
            }}
            selectedNodeId={selectedNode?.id ?? null}
          />
        ) : workspaceView === 'corkboard' ? (
          <CorkboardView
            documents={documentSummaries}
            locale={locale}
            onOpenNode={openNodeInEditor}
            onSelectNode={(nodeId) => {
              setSelectedId(nodeId)
            }}
            selectedNodeId={selectedNode?.id ?? null}
          />
        ) : (
          <ScriveningsView
            documents={binderOrderedDocuments}
            locale={locale}
            onOpenInEditor={openNodeInEditor}
            onSaveDocument={handleSaveScriveningsDocument}
            projectPath={project.projectPath}
            scopeDocumentIds={scriveningsDocuments.map((item) => item.documentId)}
            selectedNodeId={selectedNode?.id ?? null}
            title={selectedNode?.title ?? project.manifest.title}
          />
        )}
        {showReference && referenceAttachment ? (
          <>
            <ResizeHandle
              side="reference"
              onResize={(delta) => setReferenceWidth((width) => clampReferenceWidth(width - delta))}
              onResizeEnd={() => undefined}
            />
            <ReferencePane
              attachment={referenceAttachment}
              key={referenceAttachment.relativePath}
              locale={locale}
              onClose={() => setReferenceAttachment(null)}
              projectPath={project.projectPath}
            />
          </>
        ) : null}
        </div>
        {!preferences.focusMode && !contextCollapsed ? (
          <ResizeHandle
            side="right"
            onResize={(delta) => setContextWidth((w) => Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, w - delta)))}
            onResizeEnd={() => undefined}
          />
        ) : null}
        {!preferences.focusMode ? (
          <ContextPanel
            attachments={attachments}
            attachmentsBusy={attachmentsBusy}
            attachmentsDirectoryPath={attachmentsDirectoryPath}
            attachmentsLoading={attachmentsLoading}
            collapsed={contextCollapsed}
            draftBody={editorSnapshot}
            locale={locale}
            manifest={project.manifest}
            maxAttachmentSizeBytes={maxAttachmentSizeBytes}
            onImportAttachments={() => importAttachments()}
            onDefaultCitationProfileChange={handleDefaultCitationProfileChange}
            onOpenTimelineWorkspace={() => void changeView('timeline')}
            onOpenAttachment={(absolutePath) => {
              const attachment = attachments.find((entry) => entry.absolutePath === absolutePath) ?? null
              if (attachment) {
                openReference(attachment)
              }
            }}
            onOpenAttachmentsDirectory={() => {
              if (!attachmentsDirectoryPath) return
              void window.pecie.invokeSafe('path:openInFileManager', { path: attachmentsDirectoryPath })
            }}
            onOpenPreviousVersionDiff={handleOpenPreviousVersionDiff}
            onOpenWritingHubNode={(nodeId) => setSelectedId(nodeId)}
            backlinks={backlinks}
            pageDetails={documentSummaries.find((item) => item.nodeId === selectedNode?.id) ?? null}
            onUpdatePageDetails={async (patch) => {
              if (!selectedNode?.documentId) return
              const response = await window.pecie.invokeSafe('document:updateMetadata', {
                projectPath: project.projectPath,
                documentId: selectedNode.documentId,
                ...patch
              })
              handleDocumentSaved(response.document)
            }}
            onOpenBacklinkPage={openNodeInEditor}
            onOpenResearchNote={(noteId) => {
              setSelectedResearchNoteId(noteId)
              void changeView('research')
            }}
            onToggleCollapsed={toggleContext}
            project={project}
            selectedNode={selectedNode}
            pageMarkersSummary={pageMarkersSummary}
            timeline={timeline}
            timelineLoading={timelineLoading}
            writingHubNodes={writingHubNodes}
          />
        ) : null}
      </div>
    </main>
  )
}
