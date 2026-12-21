import type { BinderDocument, BinderNode, CreateProjectRequest, ProjectMetadata } from '@pecie/schemas'

import { asTyped, fillTemplateLine, projectTemplateText, type ProjectTemplateSheet, type ProjectTemplateText } from './project-template-text'

export type ProjectTemplateId = CreateProjectRequest['template']

export type ProjectDocumentTemplate = 'blank' | 'chapter' | 'notes' | 'scene'

export type ProjectTemplateDocumentBlueprint = {
  template: ProjectDocumentTemplate
  frontmatterType?: string
  includeInExport?: boolean
  body: (context: ProjectTemplateContext) => string
}

export type ProjectTemplateContext = {
  projectTitle: string
  language: string
  authorProfile: CreateProjectRequest['authorProfile']
}

export type ProjectTemplateDefinition = {
  exportProfile: string
  documentKind: ProjectMetadata['documentKind']
  binder: BinderDocument
  initialDocuments?: Record<string, ProjectTemplateDocumentBlueprint>
}

/** The places for notes and sources every project has beside its manuscript. */
export function createWritingHubNodes(prefix: string, text: ProjectTemplateText): BinderDocument['nodes'] {
  return [
    {
      id: `${prefix}-hub`,
      type: 'folder',
      title: text.hub,
      description: text.hubDescription,
      children: [`${prefix}-notes`, `${prefix}-scratchpad`, `${prefix}-sources`, `${prefix}-uploads`]
    },
    {
      id: `${prefix}-notes`,
      type: 'document',
      title: text.notes,
      description: text.notesDescription,
      path: `research/notes/${prefix}-note-di-lavoro.md`,
      documentId: `${prefix}-doc-notes`
    },
    {
      id: `${prefix}-scratchpad`,
      type: 'document',
      title: text.scratchpad,
      description: text.scratchpadDescription,
      path: `research/notes/${prefix}-appunti-rapidi.md`,
      documentId: `${prefix}-doc-scratchpad`
    },
    {
      id: `${prefix}-sources`,
      type: 'folder',
      title: text.sources,
      description: text.sourcesDescription,
      children: []
    },
    {
      id: `${prefix}-uploads`,
      type: 'folder',
      title: text.uploads,
      description: text.uploadsDescription,
      children: []
    }
  ]
}

function createSectionDocument(id: string, title: string, pathValue: string, documentId: string, description?: string): BinderNode {
  return {
    id,
    type: 'document',
    title,
    description,
    path: pathValue,
    documentId
  }
}

function createOpeningSheet(title: string, lines: string[]): string {
  return `# ${title}\n\n${lines.join('\n')}\n`
}

/** A page made of `## section` headings separated by blank lines. */
function createSectionedPage(title: string, sections: string[]): string {
  return createOpeningSheet(title, sections.flatMap((section, index) => (index === 0 ? [`## ${section}`] : ['', `## ${section}`])))
}

function sheetBody(sheet: ProjectTemplateSheet): (context: ProjectTemplateContext) => string {
  return (context) =>
    createOpeningSheet(
      sheet.heading,
      sheet.lines.map((line) =>
        fillTemplateLine(line, {
          title: context.projectTitle,
          author: context.authorProfile.name,
          department: context.authorProfile.department,
          institution: context.authorProfile.institutionName
        })
      )
    )
}

/**
 * Builds every project template with its binder titles and first pages in the
 * given project language. File paths stay the same in every language.
 */
export function getProjectTemplates(language: string): Record<ProjectTemplateId, ProjectTemplateDefinition> {
  const text = projectTemplateText(language)
  return {
    blank: {
      exportProfile: 'blank-docx',
      documentKind: 'blank',
      binder: {
        rootId: 'root',
        nodes: [
          { id: 'root', type: 'folder', title: text.project, children: ['project-sheet', 'manuscript', 'blank-hub'] },
          createSectionDocument(
            'project-sheet',
            text.projectSheet,
            'docs/frontmatter/scheda-progetto.md',
            'doc-000',
            text.projectSheetDescription
          ),
          {
            id: 'manuscript',
            type: 'folder',
            title: text.manuscript,
            description: text.manuscriptDescription,
            children: ['opening-document']
          },
          createSectionDocument(
            'opening-document',
            text.openingDocument,
            'docs/chapters/documento-iniziale.md',
            'doc-001',
            text.openingDocumentDescription
          ),
          ...createWritingHubNodes('blank', text)
        ]
      },
      initialDocuments: {
        'project-sheet': { template: 'blank', frontmatterType: 'project-sheet', body: sheetBody(text.sheets.blank) },
        'opening-document': {
          template: 'blank',
          frontmatterType: 'chapter',
          body: () => createOpeningSheet(text.openingDocument, [text.openingDocumentLine])
        }
      }
    },
    thesis: {
      exportProfile: 'thesis-pdf',
      documentKind: 'thesis',
      binder: {
        rootId: 'root',
        nodes: [
          { id: 'root', type: 'folder', title: text.project, children: ['title-page', 'manuscript', 'thesis-hub'] },
          createSectionDocument(
            'title-page',
            text.thesisTitlePage,
            'docs/frontmatter/frontespizio.md',
            'doc-000',
            text.thesisTitlePageDescription
          ),
          { id: 'manuscript', type: 'folder', title: text.manuscript, children: ['intro'] },
          createSectionDocument('intro', text.introduction, 'docs/chapters/introduzione.md', 'doc-001'),
          ...createWritingHubNodes('thesis', text)
        ]
      },
      initialDocuments: {
        'title-page': { template: 'blank', frontmatterType: 'frontespiece', body: sheetBody(text.sheets.thesis) }
      }
    },
    paper: {
      exportProfile: 'paper-docx',
      documentKind: 'paper',
      binder: {
        rootId: 'root',
        nodes: [
          { id: 'root', type: 'folder', title: text.paperRoot, children: ['title-page', 'abstract', 'body', 'paper-hub'] },
          createSectionDocument('title-page', text.titlePage, 'docs/frontmatter/pagina-titolo.md', 'doc-000'),
          createSectionDocument('abstract', text.abstract, 'docs/chapters/abstract.md', 'doc-001'),
          createSectionDocument('body', text.body, 'docs/chapters/body.md', 'doc-002'),
          ...createWritingHubNodes('paper', text)
        ]
      },
      initialDocuments: {
        'title-page': { template: 'blank', frontmatterType: 'title-page', body: sheetBody(text.sheets.paper) }
      }
    },
    book: {
      exportProfile: 'book-epub',
      documentKind: 'book',
      binder: {
        rootId: 'root',
        nodes: [
          { id: 'root', type: 'folder', title: text.bookRoot, children: ['title-page', 'outline', 'preface', 'chapter-1', 'book-hub'] },
          createSectionDocument('title-page', text.bookTitlePage, 'docs/frontmatter/pagina-titolo.md', 'doc-000'),
          createSectionDocument('outline', text.outline, 'docs/frontmatter/indice-e-architettura.md', 'doc-001'),
          createSectionDocument('preface', text.preface, 'docs/chapters/prefazione.md', 'doc-002'),
          createSectionDocument('chapter-1', text.chapterOne, 'docs/chapters/capitolo-1.md', 'doc-003'),
          ...createWritingHubNodes('book', text)
        ]
      },
      initialDocuments: {
        'title-page': { template: 'blank', frontmatterType: 'title-page', body: sheetBody(text.sheets.book) }
      }
    },
    manual: {
      exportProfile: 'manual-docx',
      documentKind: 'manual',
      binder: {
        rootId: 'root',
        nodes: [
          {
            id: 'root',
            type: 'folder',
            title: text.manualRoot,
            children: ['project-sheet', 'overview', 'setup', 'procedures', 'reference', 'manual-hub']
          },
          createSectionDocument('project-sheet', text.manualSheet, 'docs/frontmatter/scheda-manuale.md', 'doc-000'),
          createSectionDocument('overview', text.manualOverview, 'docs/frontmatter/panoramica-e-audience.md', 'doc-001'),
          createSectionDocument('setup', text.manualSetup, 'docs/chapters/installazione-e-setup.md', 'doc-002'),
          createSectionDocument('procedures', text.manualProcedures, 'docs/chapters/procedure-operative.md', 'doc-003'),
          createSectionDocument('reference', text.manualReference, 'docs/appendices/riferimento-rapido.md', 'doc-004'),
          ...createWritingHubNodes('manual', text)
        ]
      },
      initialDocuments: {
        'project-sheet': { template: 'blank', frontmatterType: 'project-sheet', body: sheetBody(text.sheets.manual) },
        overview: {
          template: 'chapter',
          frontmatterType: 'manual-overview',
          body: () => createSectionedPage(text.manualOverview, text.manualOverviewSections)
        },
        setup: {
          template: 'chapter',
          frontmatterType: 'manual-setup',
          body: () => createSectionedPage(text.manualSetup, text.manualSetupSections)
        },
        procedures: {
          template: 'chapter',
          frontmatterType: 'manual-procedures',
          body: () => createSectionedPage(text.manualProcedures, text.manualProceduresSections)
        },
        reference: {
          template: 'chapter',
          frontmatterType: 'manual-reference',
          body: () => createSectionedPage(text.manualReference, text.manualReferenceSections)
        }
      }
    },
    journal: {
      exportProfile: 'journal-docx',
      documentKind: 'journal',
      binder: {
        rootId: 'root',
        nodes: [
          {
            id: 'root',
            type: 'folder',
            title: text.journalRoot,
            children: ['issue-sheet', 'editorial', 'issue-current', 'journal-hub', 'archive']
          },
          createSectionDocument('issue-sheet', text.issueSheet, 'docs/frontmatter/scheda-numero.md', 'doc-000'),
          createSectionDocument('editorial', text.editorial, 'docs/chapters/editoriale.md', 'doc-001'),
          { id: 'issue-current', type: 'folder', title: text.currentIssue, children: ['article-1', 'article-2'] },
          createSectionDocument('article-1', text.articleOne, 'docs/chapters/articolo-1.md', 'doc-002'),
          createSectionDocument('article-2', text.articleTwo, 'docs/chapters/articolo-2.md', 'doc-003'),
          ...createWritingHubNodes('journal', text),
          { id: 'archive', type: 'folder', title: text.issueArchive, children: [] }
        ]
      },
      initialDocuments: {
        'issue-sheet': { template: 'blank', frontmatterType: 'issue-sheet', body: sheetBody(text.sheets.journal) }
      }
    },
    article: {
      exportProfile: 'article-docx',
      documentKind: 'article',
      binder: {
        rootId: 'root',
        nodes: [
          { id: 'root', type: 'folder', title: text.articleRoot, children: ['title-page', 'headline', 'body', 'article-hub'] },
          createSectionDocument('title-page', text.articleTitlePage, 'docs/frontmatter/pagina-titolo.md', 'doc-000'),
          createSectionDocument('headline', text.headline, 'docs/chapters/titolo-e-abstract.md', 'doc-001'),
          createSectionDocument('body', text.articleBody, 'docs/chapters/corpo-articolo.md', 'doc-002'),
          ...createWritingHubNodes('article', text)
        ]
      },
      initialDocuments: {
        'title-page': { template: 'blank', frontmatterType: 'title-page', body: sheetBody(text.sheets.article) }
      }
    },
    videoScript: {
      exportProfile: 'video-script-docx',
      documentKind: 'videoScript',
      binder: {
        rootId: 'root',
        nodes: [
          { id: 'root', type: 'folder', title: text.videoRoot, children: ['project-sheet', 'outline', 'script-body', 'video-script-hub'] },
          createSectionDocument('project-sheet', text.videoSheet, 'docs/frontmatter/scheda-script-video.md', 'doc-000'),
          createSectionDocument('outline', text.videoOutline, 'docs/chapters/scaletta.md', 'doc-001'),
          createSectionDocument('script-body', text.videoScript, 'docs/chapters/script.md', 'doc-002'),
          ...createWritingHubNodes('video-script', text)
        ]
      },
      initialDocuments: {
        'project-sheet': { template: 'blank', frontmatterType: 'project-sheet', body: sheetBody(text.sheets.videoScript) },
        outline: {
          template: 'chapter',
          frontmatterType: 'outline',
          body: () => createSectionedPage(text.videoOutline, text.videoOutlineSections)
        },
        'script-body': {
          template: 'scene',
          frontmatterType: 'video-script',
          body: () => createSectionedPage(text.videoScript, text.videoScriptSections)
        }
      }
    },
    screenplay: {
      exportProfile: 'screenplay-docx',
      documentKind: 'screenplay',
      binder: {
        rootId: 'root',
        nodes: [
          { id: 'root', type: 'folder', title: text.screenplayRoot, children: ['title-page', 'act-1', 'screenplay-hub'] },
          createSectionDocument('title-page', text.screenplayTitlePage, 'docs/frontmatter/pagina-titolo.md', 'doc-000'),
          { id: 'act-1', type: 'folder', title: text.actOne, children: ['scene-1'] },
          createSectionDocument('scene-1', text.sceneOne, 'docs/chapters/scena-1.md', 'doc-001'),
          ...createWritingHubNodes('screenplay', text)
        ]
      },
      initialDocuments: {
        'title-page': { template: 'blank', frontmatterType: 'title-page', body: sheetBody(text.sheets.screenplay) },
        'scene-1': {
          template: 'scene',
          frontmatterType: 'screenplay-scene',
          body: () => createSectionedPage(text.sceneOne, text.sceneSections)
        }
      }
    }
  }
}

/** The project templates in Italian, the language of the original catalog. */
export const projectTemplates = getProjectTemplates('it-IT')

/** The first page of a document added to the binder later on, in the project language. */
export function createInitialDocumentBody(documentTitle: string, template: ProjectDocumentTemplate, language: string): string {
  const text = projectTemplateText(language)
  const title = asTyped(documentTitle)
  if (template === 'chapter') {
    return createSectionedPage(title, text.newChapterSections)
  }
  if (template === 'notes') {
    return createOpeningSheet(title, text.newNoteItems.map((item) => `- ${item}`))
  }
  if (template === 'scene') {
    return createSectionedPage(title, text.newSceneSections)
  }
  return `# ${title}\n`
}

/** The wanted language when there is one, then English, then the first. */
export function closestLanguage<Language extends string>(available: readonly Language[], wanted: string): Language | undefined {
  return available.find((language) => language === wanted) ?? available.find((language) => language === 'en-US') ?? available[0]
}

export function createProjectMetadata(input: CreateProjectRequest, createdAt: string): ProjectMetadata {
  const template = projectTemplates[input.template]

  return {
    title: input.title,
    author: {
      name: input.authorProfile.name,
      role: input.authorProfile.role
    },
    defaultCitationProfileId: 'default',
    authors: [
      {
        id: 'author-primary',
        name: input.authorProfile.name,
        role: input.authorProfile.role,
        institutionName: input.authorProfile.institutionName || undefined,
        department: input.authorProfile.department || undefined,
        preferredLanguage: input.authorProfile.preferredLanguage,
        addedAt: createdAt,
        lastModifiedAt: createdAt
      }
    ],
    primaryAuthorId: 'author-primary',
    authorshipStats: [
      {
        authorId: 'author-primary',
        wordCount: 0,
        percentage: 100
      }
    ],
    institution: input.authorProfile.institutionName
      ? {
          name: input.authorProfile.institutionName,
          department: input.authorProfile.department || undefined
        }
      : undefined,
    documentKind: template.documentKind,
    defaultLanguage: input.language,
    defaultBibliographyStyle: 'apa',
    projectVisibility: 'private-local',
    containsSensitiveData: true
  }
}
