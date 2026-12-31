/**
 * The user manual's table of contents, the same in every language. Each language file fills in the text;
 * the type checker refuses a language that misses a chapter or a topic.
 */
export const MANUAL_CHAPTERS = [
  {
    id: 'start',
    topics: [
      'firstRun',
      'createProject',
      'templates',
      'openProjects',
      'manageProjects',
      'recoverProject'
    ]
  },
  {
    id: 'writing',
    topics: [
      'editor',
      'formatting',
      'editorViews',
      'saving',
      'focusModes',
      'wordGoal',
      'fonts',
      'images',
      'visualBlocks',
      'pageLinks',
      'pageOutline',
      'pageMarkers'
    ]
  },
  {
    id: 'organizing',
    topics: [
      'structure',
      'structureKeyboard',
      'pageDetails',
      'writingHub',
      'outliner',
      'corkboard',
      'scrivenings',
      'search'
    ]
  },
  {
    id: 'research',
    topics: ['researchView', 'referenceDocuments', 'citations']
  },
  {
    id: 'history',
    topics: ['timeline', 'compareRestore', 'expertTools']
  },
  {
    id: 'output',
    topics: ['export', 'exportPreview', 'exportComponents', 'share']
  },
  {
    id: 'settings',
    topics: [
      'settingsGeneral',
      'appearance',
      'previewModes',
      'privacyData',
      'templatePacks',
      'plugins',
      'aiAssistants',
      'expertMode',
      'helpAndSupport'
    ]
  }
] as const

export type ManualChapterId = (typeof MANUAL_CHAPTERS)[number]['id']
export type ManualTopicId = (typeof MANUAL_CHAPTERS)[number]['topics'][number]

export type ManualTopic = {
  title: string
  /** What the feature is for, in one or two sentences. */
  summary: string
  /** How to use it, one action per step. */
  steps: string[]
  /** What is useful to know: limits, alternatives, safety. */
  tips: string[]
}

/** Keys of the editor and the structure, listed in the Shortcuts section. */
export const SHORTCUT_IDS = [
  'save',
  'heading',
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'bullets',
  'numbered',
  'checklist',
  'quote',
  'link',
  'image',
  'citation',
  'footnote',
  'inlineCode',
  'codeBlock',
  'highlight',
  'superscript',
  'subscript',
  'table',
  'structureMove',
  'structureFirstLast',
  'structureOpenClose',
  'structureOpenPage',
  'structureReorder',
  'structureDelete',
  'leaveFocus'
] as const

export type ShortcutId = (typeof SHORTCUT_IDS)[number]

export type MarkdownExample = {
  title: string
  description: string
  /** Markdown shown as written and as rendered: example words are in the manual's language. */
  snippet: string
  /** False when the example cannot be drawn inside the guide, such as an image from the project's own folder. */
  rendered?: false
}

export type ManualContent = {
  /** Intro shown above the chapter list, and the label of the manual's search field. */
  intro: string
  searchLabel: string
  searchEmpty: string
  /** Accessible name of the list of chapters. */
  chaptersLabel: string
  stepsHeading: string
  tipsHeading: string
  chapters: Record<ManualChapterId, { title: string; intro: string }>
  topics: Record<ManualTopicId, ManualTopic>
  markdown: {
    intro: string[]
    sections: { title: string; intro?: string; items: MarkdownExample[] }[]
    notes: string[]
  }
  shortcuts: {
    /** Says that Ctrl is Cmd on macOS. */
    note: string
    editingTitle: string
    structureTitle: string
    labels: Record<ShortcutId, string>
    /** Key names as printed on keyboards in the manual's language. */
    keyNames: Record<
      'Ctrl' | 'Shift' | 'Alt' | 'Home' | 'End' | 'Enter' | 'Delete' | 'Escape',
      string
    >
  }
}

/** `{ui.key}` in the manual names an interface control by its label in the current language. */
export const UI_LABEL_TOKEN = /\{ui\.([A-Za-z0-9_]+)\}/g
