import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { dictionaries, localeLabel, SUPPORTED_LOCALES, t } from './i18n'

const english = dictionaries['en-US'] as Record<string, string>
const placeholders = (text: string): string[] => (text.match(/\{\w+\}|\{\w+, plural,/g) ?? []).sort()
/** Every plural message keeps an `other` form, and each form shows the number. */
const pluralFormsAreComplete = (text: string): boolean =>
  [...text.matchAll(/\{\w+, plural,((?:\s*\w+ \{[^{}]*\})+)\s*\}/g)].every(
    ([, branches]) => /\bother \{/.test(branches) && [...branches.matchAll(/\w+ \{([^{}]*)\}/g)].every(([, form]) => form.includes('#'))
  )

// Words spelled the same in at least one language: product and engine names, formats, short shared nouns.
const SAME_IN_EVERY_LANGUAGE = new Set([
  'binder',
  'markdown',
  'info',
  'exportRuntimeCapability_pandoc',
  'exportRuntimeCapability_weasyprint',
  'exportRuntimeCapability_xelatex',
  'exportRuntimeCapability_pdflatex',
  'exportRuntimeCapability_lualatex',
  'fontCategory_display',
  'fontCategory_slab',
  'fontCategory_mono',
  'pluginManagerTitle',
  'shareSeverity_info',
  'workspaceViewEditor',
  'statusLabel',
  'tagsLabel',
  'includeInExportLabel',
  'markdownImage',
  'markdownPlaceholderInlineCode',
  'researchKindIdea',
  'researchKindLabel_idea',
  'roleEditor',
  'roleStudent',
  'template_manual',
  'guideCenterSectionManual',
  'template_paper',
  'template_article',
  'newNodePosition',
  'formattingGroupCore',
  'documentStatusFinal',
  'format',
  'institution',
  'type',
  'document',
  'documents',
  'structure',
  'expertCommit',
  'expertTabTags',
  'citationSourcesCount',
  'citationLibraryDiagnosticSeverityError',
  'markdownLink',
  'searchFilterType',
  'searchFilterTypeNote',
  'newNodeTemplateNotes',
  'timelineKind_checkpoint',
  'expertKind_checkpoint',
  'themeSystem',
  'pdfZoomLevel',
  'researchNotesMetric'
])

// Names a language keeps on purpose: Italian product vocabulary and words spelled the same in that language.
const SAME_BY_LANGUAGE: Partial<Record<string, string[]>> = {
  'it-IT': ['privacy'],
  'de-DE': ['templatePacksVersion'],
  'fr-FR': ['description', 'pluginManagerDiagnosticCount', 'templatePacksVersion'],
  'nl-NL': ['binderManuscript', 'pageDetailsTags', 'searchFiltersLegend', 'privacy', 'researchLinksMetric', 'visualBlocksMermaid'],
  'pl-PL': ['visualBlocksMermaid']
}

describe('interface languages', () => {
  it('offers the eight languages of the suite', () => {
    expect(SUPPORTED_LOCALES).toEqual(['it-IT', 'en-US', 'de-DE', 'es-ES', 'fr-FR', 'nl-NL', 'pl-PL', 'pt-PT'])
  })

  it.each(SUPPORTED_LOCALES)('%s has every English key, with the same placeholders and no empty text', (locale) => {
    const dictionary = dictionaries[locale] as Record<string, string>
    expect(Object.keys(dictionary).sort()).toEqual(Object.keys(english).sort())
    for (const [key, value] of Object.entries(dictionary)) {
      expect(value.trim(), `${locale} ${key}`).not.toBe('')
      expect(placeholders(value), `${locale} ${key}`).toEqual(placeholders(english[key]))
      expect(pluralFormsAreComplete(value), `${locale} ${key} plural forms`).toBe(true)
    }
  })

  it.each(SUPPORTED_LOCALES.filter((locale) => locale !== 'en-US'))('%s translates the interface instead of falling back to English', (locale) => {
    const dictionary = dictionaries[locale] as Record<string, string>
    const untranslated = Object.keys(english).filter(
      (key) =>
        !key.startsWith('locale_') &&
        !SAME_IN_EVERY_LANGUAGE.has(key) &&
        !(SAME_BY_LANGUAGE[locale] ?? []).includes(key) &&
        dictionary[key] === english[key] &&
        /[a-z]{3}/.test(english[key])
    )
    expect(untranslated).toEqual([])
  })

  it('keeps the French non-breaking space before high punctuation and inside guillemets', () => {
    for (const [key, value] of Object.entries(dictionaries['fr-FR'] as Record<string, string>)) {
      expect(value, key).not.toMatch(/\S [:;?!»]/)
      expect(value, key).not.toMatch(/« /)
    }
  })

  it('names every language in its own language', () => {
    expect(SUPPORTED_LOCALES.map(localeLabel)).toEqual([
      'Italiano',
      'English',
      'Deutsch',
      'Español',
      'Français',
      'Nederlands',
      'Polski',
      'Português'
    ])
  })

  it('fills placeholders and falls back to the key when the text is unknown', () => {
    expect(t('nl-NL', 'errorTagExists', { name: 'concept' })).toContain('“concept”')
    expect(t('pl-PL', 'errorTagExists', { name: 'szkic' })).toContain('„szkic”')
    expect(t('de-DE', 'no-such-key')).toBe('no-such-key')
  })

  it('has a text for every key the interface asks for by name', async () => {
    const sources: string[] = []
    const walk = async (directory: string): Promise<void> => {
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        const full = path.join(directory, entry.name)
        if (entry.isDirectory()) await walk(full)
        else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) sources.push(await readFile(full, 'utf8'))
      }
    }
    await walk(__dirname)
    const used = new Set(sources.flatMap((source) => [...source.matchAll(/\bt\(\s*[\w.]+,\s*'([^']+)'/g)].map(([, key]) => key)))
    expect(used.size).toBeGreaterThan(500)
    expect([...used].filter((key) => !(key in english))).toEqual([])
  })

  it('chooses the plural form of each language', () => {
    expect(t('en-US', 'searchResultsCount', { count: '1' })).toBe('1 result')
    expect(t('en-US', 'searchResultsCount', { count: '3' })).toBe('3 results')
    expect(t('it-IT', 'attachmentsImported', { count: '1' })).toBe('1 allegato importato.')
    expect(t('pl-PL', 'searchResultsCount', { count: '1' })).toBe('1 wynik')
    expect(t('pl-PL', 'searchResultsCount', { count: '3' })).toBe('3 wyniki')
    expect(t('pl-PL', 'searchResultsCount', { count: '5' })).toBe('5 wyników')
    expect(t('pl-PL', 'searchResultsCount', { count: '22' })).toBe('22 wyniki')
    expect(t('fr-FR', 'toastMilestoneReached', { count: '1000', document: 'Chapitre 1' })).toBe(
      'Vous avez atteint 1000 mots dans Chapitre 1.'
    )
    expect(t('de-DE', 'recoveryOffer', { count: '1' })).toMatch(/^In docs\/ und research\/ liegt 1 Text\./)
  })
})
