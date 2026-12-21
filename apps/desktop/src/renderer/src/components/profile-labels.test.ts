import { describe, expect, it } from 'vitest'

import { defaultExportProfilesByTemplate } from '@pecie/domain'

import { citationProfileLabel, exportProfileLabel, localizeLogLine } from './utils'

describe('names of profiles', () => {
  it('shows default export profiles in the language of the interface', () => {
    const thesisPdf = { id: 'thesis-pdf', label: 'Tesi - PDF' }
    expect(exportProfileLabel('en-US', thesisPdf)).toBe('Thesis - PDF')
    expect(exportProfileLabel('de-DE', thesisPdf)).toBe('Abschlussarbeit - PDF')
    expect(exportProfileLabel('en-US', { id: 'blank-txt', label: 'Documento vuoto - Plain Text' })).toBe('Custom Blank - Plain text')
    expect(exportProfileLabel('fr-FR', { id: 'book-markdown-pdf', label: 'Libro - PDF Markdown puro' })).toBe('Livre / Essai - PDF depuis Markdown')
  })

  it('gives each default profile of a template its own name', () => {
    for (const profiles of Object.values(defaultExportProfilesByTemplate)) {
      expect(new Set(profiles.map((profile) => exportProfileLabel('en-US', profile))).size).toBe(profiles.length)
    }
  })

  it('keeps names chosen by people', () => {
    expect(exportProfileLabel('en-US', { id: 'thesis-pdf', label: 'For the printer' })).toBe('For the printer')
    expect(citationProfileLabel('it-IT', { label: 'APA' })).toBe('APA')
    expect(citationProfileLabel('it-IT', { label: 'Default citation profile' })).toBe('Profilo di citazione predefinito')
  })

  it('tells template errors in the language of the interface', () => {
    const line = '‹pecie-error›{"code":"export-template-error","params":{"file":"a.tex","line":"27","detail":"Undefined"}}‹/pecie-error›'
    expect(localizeLogLine('it-IT', line)).toBe('Errore nel modello a.tex, riga 27: Undefined')
  })
})
