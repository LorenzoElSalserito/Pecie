import { describe, expect, it } from 'vitest'

import {
  fillTemplateLine,
  PROJECT_TEMPLATE_LOCALES,
  PROJECT_TEMPLATE_TEXT,
  projectTemplateText,
  type ProjectTemplateText
} from './project-template-text'
import { createInitialDocumentBody, getProjectTemplates, projectTemplates, type ProjectTemplateId } from './project-templates'

const context = (language: string) => ({
  projectTitle: 'Harbour Lights',
  language,
  authorProfile: { name: 'Ada Writer', role: 'writer' as const, institutionName: '', department: '', preferredLanguage: 'en-US' as const }
})

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, shape(entry)]))
  return typeof value
}

describe('project template text', () => {
  it.each(PROJECT_TEMPLATE_LOCALES)('%s has the same structure as English, with no empty lines where text is expected', (locale) => {
    expect(shape(PROJECT_TEMPLATE_TEXT[locale])).toEqual(shape(PROJECT_TEMPLATE_TEXT['en-US']))
    const placeholders = (lines: string[]) => lines.join('\n').match(/\{\w+(?:\|[^}]*)?\}/g)?.map((token) => token.replace(/\|.*\}/, '}'))
    for (const [name, sheet] of Object.entries(PROJECT_TEMPLATE_TEXT[locale].sheets)) {
      expect(placeholders(sheet.lines), `${locale} ${name}`).toEqual(placeholders(PROJECT_TEMPLATE_TEXT['en-US'].sheets[name as keyof ProjectTemplateText['sheets']].lines))
    }
  })

  it('picks the project language, then the same language, then English', () => {
    expect(projectTemplateText('pl-PL').openingDocument).toBe('Dokument początkowy')
    expect(projectTemplateText('de-AT').openingDocument).toBe('Startdokument')
    expect(projectTemplateText('ja-JP').openingDocument).toBe('Opening document')
    expect(projectTemplateText(undefined).openingDocument).toBe('Opening document')
  })

  it('fills author details and falls back to the placeholder text', () => {
    expect(fillTemplateLine('**Department:** {department|[Enter it]}', { title: 'T', author: 'A' })).toBe('**Department:** [Enter it]')
    expect(fillTemplateLine('**Department:** {department|[Enter it]}', { title: 'T', author: 'A', department: 'History' })).toBe(
      '**Department:** History'
    )
    expect(fillTemplateLine('{title} by {author}', { title: 'T', author: 'A' })).toBe('T by A')
  })

  it('writes titles and names so that the page shows them as they were typed', () => {
    expect(fillTemplateLine('**Title:** {title}, {author}', { title: 'Sea <io> & *stars* [1]', author: '_Ada_ snake_case' })).toBe(
      '**Title:** Sea \\<io> & \\*stars\\* \\[1\\], \\_Ada\\_ snake_case'
    )
    expect(createInitialDocumentBody('L’odore del <mare>', 'blank', 'it-IT')).toBe('# L’odore del \\<mare>\n')
  })

  it('keeps the French non-breaking space before colons', () => {
    const lines = Object.values(PROJECT_TEMPLATE_TEXT['fr-FR'].sheets).flatMap((sheet) => sheet.lines)
    expect(lines.filter((line) => / :/.test(line))).toEqual([])
    expect(lines.some((line) => line.includes(' :'))).toBe(true)
  })
})

describe('localized project templates', () => {
  const ids = Object.keys(projectTemplates) as ProjectTemplateId[]

  it.each(PROJECT_TEMPLATE_LOCALES)('%s keeps the same binder ids, paths and first pages as Italian', (locale) => {
    const localized = getProjectTemplates(locale)
    for (const id of ids) {
      const strip = (nodes: typeof localized[ProjectTemplateId]['binder']['nodes']) =>
        nodes.map(({ id: nodeId, type, path, documentId, ...rest }) => ({ nodeId, type, path, documentId, children: 'children' in rest ? rest.children : undefined }))
      expect(strip(localized[id].binder.nodes)).toEqual(strip(projectTemplates[id].binder.nodes))
      expect(Object.keys(localized[id].initialDocuments ?? {})).toEqual(Object.keys(projectTemplates[id].initialDocuments ?? {}))
    }
  })

  it('writes a new English project in English', () => {
    const blank = getProjectTemplates('en-US').blank
    expect(blank.binder.nodes.map((node) => node.title)).toContain('Opening document')
    const sheet = blank.initialDocuments?.['project-sheet']?.body(context('en-US'))
    expect(sheet).toContain('# Project sheet')
    expect(sheet).toContain('**Project title:** Harbour Lights')
    expect(sheet).toContain('**Author:** Ada Writer')
  })

  it('writes the thesis title page in Polish with placeholders for missing details', () => {
    const body = getProjectTemplates('pl-PL').thesis.initialDocuments?.['title-page']?.body(context('pl-PL')) ?? ''
    expect(body.startsWith('# Strona tytułowa\n')).toBe(true)
    expect(body).toContain('**Wydział / Katedra:** [Wpisz wydział]')
  })

  it('gives pages added later headings in the project language', () => {
    expect(createInitialDocumentBody('Kapitel', 'chapter', 'de-DE')).toBe('# Kapitel\n\n## Ziel\n\n## Entwicklung\n\n## Abschluss\n')
    expect(createInitialDocumentBody('Notes', 'notes', 'en-US')).toBe('# Notes\n\n- Key point\n- Source\n- To explore\n')
    expect(createInitialDocumentBody('Scena', 'scene', 'it-IT')).toBe('# Scena\n\n## Contesto\n\n## Azione\n\n## Esito\n')
    expect(createInitialDocumentBody('Leeg', 'blank', 'nl-NL')).toBe('# Leeg\n')
  })
})
