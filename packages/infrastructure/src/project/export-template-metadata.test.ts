import { describe, expect, it } from 'vitest'

import { templateMetadata } from './export-template-metadata'

const NOW = new Date(2026, 11, 21, 12)
const project = {
  subtitle: ' Un saggio ',
  institution: { name: 'Università Esempio' },
  documentKind: 'thesis' as const,
  defaultLanguage: 'it-IT'
}

describe('templateMetadata', () => {
  it('gives the project fields to profiles with a template or a theme', () => {
    const expected = {
      'pecie-subtitle': 'Un saggio',
      'pecie-date': '21 dicembre 2026',
      'pecie-institution': 'Università Esempio',
      'pecie-document-kind': 'thesis'
    }
    expect(templateMetadata(project, { template: 'page.html' }, NOW)).toEqual(expected)
    expect(templateMetadata(project, { theme: 'paper.docx' }, NOW)).toEqual(expected)
  })

  it('leaves profiles without a template or a theme as they were', () => {
    expect(templateMetadata(project, {}, NOW)).toEqual({})
  })

  it('omits empty fields and survives a project language Intl does not know', () => {
    expect(
      templateMetadata(
        { subtitle: ' ', institution: { name: '' }, documentKind: 'blank', defaultLanguage: 'not a language' },
        { template: 'page.html' },
        NOW
      )
    ).toEqual({ 'pecie-date': '2026-12-21' })
  })
})
