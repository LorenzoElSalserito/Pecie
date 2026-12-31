import type React from 'react'

import type {
  AppBootstrapResponse,
  AppSettings,
  AttachmentRecord,
  AbsorbBinderNodeResponse,
  AuthorProfile,
  BinderNode,
  CreateProjectResponse,
  DocumentChangedEvent,
  DocumentRecord,
  DiffDocumentResponse,
  ListTimelineResponse,
  OpenProjectResponse,
  PdfLibraryItem,
  ResearchLinkMap,
  ResearchLinkRelation,
  ResearchNoteKind,
  ResearchNoteRecord,
  ShareImportMode,
  ShareIncludeKind,
  SharePackageManifest,
  RestoreDocumentResponse,
  SupportedLocale
} from '@pecie/schemas'

import type { ExternalChangeOutcome } from '../hooks/external-document-change'
import type { Backlinks } from './utils'
import type { SearchMilestone } from './search-filters'

export type TemplateId = 'blank' | 'thesis' | 'paper' | 'book' | 'manual' | 'journal' | 'article' | 'videoScript' | 'screenplay'
export type LoadedProject = CreateProjectResponse | OpenProjectResponse | null
export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error'
export type VisibleBinderNode = BinderNode & { depth: number; parentId: string | null; isExpanded?: boolean }
export type BinderTemplateId = 'blank' | 'chapter' | 'notes' | 'scene'
export type ToastTone = 'success' | 'info' | 'error'
export type EditorFormatAction =
  | 'heading'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'bullets'
  | 'numbered'
  | 'checklist'
  | 'quote'
  | 'link'
  | 'image'
  | 'citation'
  | 'footnote'
  | 'inlineCode'
  | 'codeBlock'
  | 'highlight'
  | 'superscript'
  | 'subscript'
  | 'table'
export type EditorViewMode = 'write' | 'preview' | 'split'
export type WorkspaceViewMode = 'editor' | 'research' | 'timeline' | 'outliner' | 'corkboard' | 'scrivenings'
export type ExportFormatId = 'pdf' | 'docx' | 'odt' | 'rtf' | 'epub' | 'html' | 'latex' | 'jats' | 'tei' | 'md' | 'txt'
export type ShareIncludeId = ShareIncludeKind
export type ShareImportModeId = ShareImportMode
export type GuideCenterSection = 'quick-start' | 'manual' | 'ui-tour' | 'markdown-guide' | 'shortcuts'

export type ToastItem = {
  id: string
  tone: ToastTone
  message: string
}

export type ComposerDraft = {
  title: string
  projectName: string
  template: TemplateId
  /** A project structure from an installed pack, chosen in place of `template`. */
  packStructure?: { packId: string; structureId: string }
  language: SupportedLocale
  directory: string
}

export type WorkspacePreferences = {
  focusMode: boolean
  typewriterMode: boolean
}

export type PageMarkersSummary = {
  body: string
  announcement?: string
}

export type WorkspaceFieldsProps = {
  locale: SupportedLocale
  settings: AppSettings
  setSettings: (settings: AppSettings) => void
}

export type AuthorFieldsProps = WorkspaceFieldsProps
  & {
    nameError?: string | null
  }

export type SetupWizardProps = {
  bootstrap: AppBootstrapResponse
  onPreviewChange?: (preview: Pick<AppSettings, 'theme' | 'fontPreference' | 'uiZoom'> | null) => void
  onComplete: (settings: AppSettings) => Promise<void>
}

export type SettingsDialogProps = {
  open: boolean
  settings: AppSettings
  appDataDirectory: string
  currentProjectPath?: string
  currentProjectKind?: string
  onPreviewChange?: (preview: Pick<AppSettings, 'theme' | 'fontPreference' | 'uiZoom'> | null) => void
  onClose: () => void
  onPrepareUninstall: () => Promise<void>
  onSave: (settings: AppSettings) => Promise<void>
}

export type OpenProjectDialogProps = {
  open: boolean
  locale: SupportedLocale
  workspaceDirectory: string
  recentProjectPaths: string[]
  onClose: () => void
  onOpenProject: (projectPath: string) => Promise<void>
}

export type ProjectLibraryDialogProps = {
  open: boolean
  locale: SupportedLocale
  settings: AppSettings
  currentProjectPath?: string
  onClose: () => void
  onOpenProject: (projectPath: string) => Promise<void>
  onArchiveProject: (projectPath: string) => Promise<void>
  onRestoreProject: (projectPath: string) => Promise<void>
  onDeleteProject: (projectPath: string) => Promise<void>
}

export type LauncherProps = {
  settings: AppSettings
  appVersion: string
  quickResume?: AppBootstrapResponse['quickResume']
  recentProjects: AppBootstrapResponse['recentProjects']
  onForgetRecentProject: (projectPath: string) => Promise<void>
  onOpenGuide: () => void
  onOpenInfo: () => void
  onOpenProjectLibrary: () => void
  onOpenProjectDialog: () => void
  onOpenSettings: () => void
  onOpenRecentProject: (projectPath: string) => Promise<void>
  onProjectCreated: (project: CreateProjectResponse) => Promise<void> | void
}

export type WorkspaceHeaderProps = {
  locale: SupportedLocale
  project: NonNullable<LoadedProject>
  selectedNode: VisibleBinderNode | null
  hasUnsavedChanges: boolean
  onBackToProjects: () => void
  onManageProjects: () => void
  onSelectNode: (nodeId: string) => void
  onToggleBinder: () => void
  onToggleContext: () => void
  onNewProject: () => void
  onOpenProject: () => void
  onOpenExport: () => void
  onOpenShare: () => void
  onOpenGuide: () => void
  onOpenSettings: () => void
  /** Present only while expert mode is on. */
  onOpenExpertTools?: () => void
  binderCollapsed: boolean
  contextCollapsed: boolean
  workspaceView: WorkspaceViewMode
  onChangeWorkspaceView: (view: WorkspaceViewMode) => void
}

export type BinderNodeDialogProps = {
  open: boolean
  locale: SupportedLocale
  /** The language of the project, which its new pages are written in. */
  language: string
  projectPath: string
  parentTitle: string
  documentOptions: Array<{ documentId: string; label: string }>
  placementOptions: Array<{ value: 'inside-end' | 'inside-start' | 'before' | 'after'; label: string }>
  onClose: () => void
  onCreate: (payload: {
    nodeType: 'folder' | 'document'
    title: string
    description: string
    template: BinderTemplateId
    placement: 'inside-end' | 'inside-start' | 'before' | 'after'
    duplicateFromDocumentId?: string
  }) => Promise<void>
}

export type BinderPanelProps = {
  locale: SupportedLocale
  project: NonNullable<LoadedProject>
  projectTitle: string
  attachments: AttachmentRecord[]
  attachmentsBusy: boolean
  attachmentsLoading: boolean
  selectedNode: VisibleBinderNode | null
  selectedId: string
  setSelectedId: (nodeId: string) => void
  toggleFolder: (nodeId: string) => boolean
  visibleNodes: VisibleBinderNode[]
  collapsed: boolean
  onToggleCollapsed: () => void
  onBinderChange: (binder: NonNullable<LoadedProject>['binder']) => void
  onOpenAttachment: (attachment: AttachmentRecord) => void
  onImportAttachments: (paths?: string[]) => Promise<void>
  onOpenGlobalSearch: () => void
  onAbsorbSupportNode: AbsorbSupportNode
  dirtyDocumentId?: string | null
  /** How many pages outside these nodes link into them with `[[Title]]`. */
  countIncomingTextLinks: (nodeIds: Set<string>) => number
}

/** Joins a note to a page. Null when it could not be done, and the person was told why. */
export type AbsorbSupportNode = (payload: {
  sourceNodeId: string
  targetDocumentId: string
  insertion: 'prepend' | 'append' | 'offset'
  offset?: number
}) => Promise<AbsorbBinderNodeResponse | null>

export type EditorSurfaceProps = {
  locale: SupportedLocale
  project: NonNullable<LoadedProject>
  appSettings: AppSettings
  selectedNode: VisibleBinderNode | null
  reloadToken?: number
  authorProfile: AuthorProfile
  ingestedDocumentId?: string | null
  onImportAttachments?: (paths?: string[]) => Promise<void>
  onAbsorbSupportNode?: AbsorbSupportNode
  preferences: WorkspacePreferences
  onPreferencesChange: (preferences: WorkspacePreferences) => void
  onUpdateAppSettings: (settings: AppSettings) => Promise<void>
  onDocumentSaved: (document: DocumentRecord) => void
  onManualSaved: () => void
  onExternalDocumentChange?: (outcome: ExternalChangeOutcome, source: DocumentChangedEvent['source'], otherPage?: string) => void
  onBodySnapshot: (body: string) => void
  onSaveStateChange?: (saveState: SaveState, documentId: string | null) => void
  onWordCountChange?: (wordCount: number, documentId: string | null) => void
  onSelectionRangeChange?: (range: { startOffset: number; endOffset: number } | null) => void
  onPageMarkersSummaryChange?: (summary: PageMarkersSummary | null) => void
  /** Opens a page of the binder, as a `[[link]]` in the preview does. */
  onOpenNode?: (nodeId: string) => void
}

export type PageDetailsPatch = { status?: string; tags?: string[]; summary?: string; includeInExport?: boolean }

export type WorkspaceDocumentSummary = {
  nodeId: string
  documentId: string
  title: string
  path: string
  status: string
  tags: string[]
  summary: string
  includeInExport: boolean
  updatedAt: string
  wordCount: number
  body: string
}

export type ResearchViewProps = {
  locale: SupportedLocale
  projectPath: string
  notes: ResearchNoteRecord[]
  pdfItems: PdfLibraryItem[]
  graph: ResearchLinkMap | null
  selectedNoteId: string | null
  selectedPdfId: string | null
  selectedBinderDocumentId: string | null
  onSelectNote: (noteId: string) => void
  onSelectPdf: (pdfId: string) => void
  onCreateNote: (payload: { title: string; kind: ResearchNoteKind; body: string }) => Promise<void>
  onImportPdf: (sourcePaths?: string[]) => Promise<void>
  onCreateLink: (payload: {
    sourceType: 'note' | 'pdf' | 'binder-document'
    sourceId: string
    targetType: 'note' | 'pdf' | 'binder-document'
    targetId: string
    relation: ResearchLinkRelation
  }) => Promise<void>
  binderDocuments: WorkspaceDocumentSummary[]
}

export type ContextPanelProps = {
  locale: SupportedLocale
  project: NonNullable<LoadedProject>
  manifest: OpenProjectResponse['manifest']
  selectedNode: BinderNode | null
  draftBody: string
  writingHubNodes: BinderNode[]
  attachments: AttachmentRecord[]
  attachmentsDirectoryPath: string
  maxAttachmentSizeBytes: number
  attachmentsLoading: boolean
  attachmentsBusy: boolean
  timeline: ListTimelineResponse | null
  timelineLoading: boolean
  pageMarkersSummary?: PageMarkersSummary | null
  onOpenTimelineWorkspace: () => void
  onOpenPreviousVersionDiff: () => Promise<void>
  onDefaultCitationProfileChange: (profileId: string) => void
  onOpenWritingHubNode: (nodeId: string) => void
  onImportAttachments: () => void
  onOpenAttachmentsDirectory: () => void
  onOpenAttachment: (absolutePath: string) => void
  /** What points at the selected page; null when no page is selected. */
  backlinks: Backlinks | null
  /** Status, tags and summary of the selected page; null while it loads or when none is selected. */
  pageDetails: WorkspaceDocumentSummary | null
  onUpdatePageDetails: (patch: PageDetailsPatch) => Promise<void>
  onOpenBacklinkPage: (nodeId: string) => void
  onOpenResearchNote: (noteId: string) => void
  collapsed: boolean
  onToggleCollapsed: () => void
}

export type HistoryDiffDialogProps = {
  open: boolean
  locale: SupportedLocale
  title: string
  subtitle?: string
  diff: DiffDocumentResponse | RestoreDocumentResponse['preview'] | null
  busy?: boolean
  canRestore?: boolean
  onClose: () => void
  onRestore?: () => Promise<void>
  onRestoreSelection?: (selection: { startOffset: number; endOffset: number }) => Promise<void>
}

export type WorkspaceProps = {
  locale: SupportedLocale
  project: NonNullable<LoadedProject>
  authorProfile: AuthorProfile
  appSettings: AppSettings
  onSelectionChange: (node: BinderNode | null) => void
  onProjectChange: (project: NonNullable<LoadedProject>) => void
  onUpdateAppSettings: (settings: AppSettings) => Promise<void>
  onManualDocumentSaved: () => void
  onNotify: (message: string, tone?: ToastTone) => void
  onOpenGuide: () => void
  onBackToProjects: () => void
  onManageProjects: () => void
  onNewProject: () => void
  onOpenProject: () => void
  onOpenExport: () => void
  onOpenShare: () => void
  onOpenSettings: () => void
}

export type OutlinerViewProps = {
  locale: SupportedLocale
  documents: WorkspaceDocumentSummary[]
  selectedNodeId: string | null
  onSelectNode: (nodeId: string) => void
  /** Opens the page in the editor: a second activation, or a double click. */
  onOpenNode: (nodeId: string) => void
}

export type CorkboardViewProps = {
  locale: SupportedLocale
  documents: WorkspaceDocumentSummary[]
  selectedNodeId: string | null
  onSelectNode: (nodeId: string) => void
  /** Opens the page in the editor: a second activation, or a double click. */
  onOpenNode: (nodeId: string) => void
}

export type ScriveningsViewProps = {
  locale: SupportedLocale
  projectPath: string
  title: string
  /** Every page of the project in binder order, with its depth for the page picker. */
  documents: Array<WorkspaceDocumentSummary & { depth: number }>
  /** Pages the binder selection covers: the starting composite. */
  scopeDocumentIds: string[]
  selectedNodeId: string | null
  onOpenInEditor: (nodeId: string) => void
  /** Saves one page to its own file. */
  onSaveDocument: (documentId: string, body: string) => Promise<void>
}

export type TimelineViewProps = {
  locale: SupportedLocale
  selectedNode: BinderNode | null
  timeline: ListTimelineResponse | null
  timelineLoading: boolean
  onOpenPreviousVersionDiff: () => Promise<void>
  onOpenTimelineDiff: (timelineEventId: string, kind: 'checkpoint' | 'milestone' | 'restore') => Promise<void>
  onOpenRestorePreview: (timelineEventId: string) => Promise<void>
  onCreateMilestone: (payload: { label: string; noteMarkdown?: string }) => Promise<boolean>
  onRepairTimeline: () => Promise<void>
}

export type GlobalSearchDialogProps = {
  open: boolean
  locale: SupportedLocale
  projectPath: string
  /** Every page with its metadata, for the tag, status, type and date filters. */
  documents: WorkspaceDocumentSummary[]
  milestones: SearchMilestone[]
  onClose: () => void
  onOpenDocument: (documentId: string) => void
  onOpenAttachment: (relativePath: string) => void
}

export type ExportDialogProps = {
  open: boolean
  locale: SupportedLocale
  appSettings: AppSettings
  project: NonNullable<LoadedProject> | null
  selectedNode: BinderNode | null
  workspaceDirectory: string
  onUpdateAppSettings: (settings: AppSettings) => Promise<void>
  onClose: () => void
}

export type ShareDialogProps = {
  open: boolean
  locale: SupportedLocale
  project: NonNullable<LoadedProject> | null
  workspaceDirectory: string
  onClose: () => void
  onImportOpenedProject: (projectPath: string) => Promise<void>
}

export type SharePreviewState = {
  manifest: SharePackageManifest
  outputPath: string
}

export type OnboardingOverlayProps = {
  open: boolean
  locale: SupportedLocale
  tutorialId: string
  initialStepIndex?: number
  onProgress: (payload: { tutorialId: string; stepIndex: number; status: 'running' | 'paused' }) => void
  onDismiss: (result: 'completed' | 'skipped') => void
}

export type ImageInsertDialogProps = {
  open: boolean
  locale: SupportedLocale
  projectPath: string
  documentRelativePath: string
  onClose: () => void
  onInsert: (markdownSnippet: string) => void
}

export type GuideCenterDialogProps = {
  open: boolean
  locale: SupportedLocale
  initialSection: GuideCenterSection
  tutorialProgress: AppSettings['tutorialProgress']
  onStartTutorial: (tutorialId: string) => void
  onResetTutorial: (tutorialId: string) => void
  onClose: () => void
}

export type InfoDialogProps = {
  open: boolean
  locale: SupportedLocale
  version: string
  onClose: () => void
}

export type ToastViewportProps = {
  toasts: ToastItem[]
  dismissLabel: string
  onDismiss: (toastId: string) => void
}

export type MonacoEditorComponent = (props: Record<string, unknown>) => React.JSX.Element

export const templateIds: TemplateId[] = ['blank', 'thesis', 'paper', 'book', 'manual', 'journal', 'article', 'videoScript', 'screenplay']
export const authorRoles: AuthorProfile['role'][] = ['student', 'researcher', 'writer', 'editor', 'author']
export const exportFormats: Array<{ id: ExportFormatId; label: string; extension: string }> = [
  { id: 'pdf', label: 'PDF', extension: 'pdf' },
  { id: 'docx', label: 'DOCX', extension: 'docx' },
  { id: 'odt', label: 'ODT', extension: 'odt' },
  { id: 'rtf', label: 'RTF', extension: 'rtf' },
  { id: 'epub', label: 'EPUB', extension: 'epub' },
  { id: 'html', label: 'HTML', extension: 'html' },
  { id: 'latex', label: 'LaTeX (.tex)', extension: 'tex' },
  { id: 'jats', label: 'JATS XML', extension: 'xml' },
  { id: 'tei', label: 'TEI XML', extension: 'xml' },
  { id: 'md', label: 'Markdown', extension: 'md' },
  { id: 'txt', label: 'Plain Text', extension: 'txt' }
]
