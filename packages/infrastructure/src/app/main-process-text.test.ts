import { describe, expect, it } from 'vitest'

import { MAIN_PROCESS_TEXT, mainProcessText } from './main-process-text'

describe('main process text', () => {
  it('covers the eight interface languages with every string written', () => {
    expect(Object.keys(MAIN_PROCESS_TEXT).sort()).toEqual(['de-DE', 'en-US', 'es-ES', 'fr-FR', 'it-IT', 'nl-NL', 'pl-PL', 'pt-PT'])
    for (const text of Object.values(MAIN_PROCESS_TEXT)) {
      expect(Object.values(text).every((value) => value.trim().length > 0)).toBe(true)
    }
  })

  it('speaks the interface language', () => {
    expect(mainProcessText('nl-NL').splashHint).toBe('Werkruimte laden…')
    expect(mainProcessText('it-IT').projectFilter).toBe('Progetto Pecie')
  })
})
