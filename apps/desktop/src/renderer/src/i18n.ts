import type { SupportedLocale } from '@pecie/schemas'

import { deDE } from './locales/de-DE'
import { enUS, type Dictionary } from './locales/en-US'
import { esES } from './locales/es-ES'
import { frFR } from './locales/fr-FR'
import { itIT } from './locales/it-IT'
import { nlNL } from './locales/nl-NL'
import { plPL } from './locales/pl-PL'
import { ptPT } from './locales/pt-PT'

export type { Dictionary }

export const SUPPORTED_LOCALES: SupportedLocale[] = ['it-IT', 'en-US', 'de-DE', 'es-ES', 'fr-FR', 'nl-NL', 'pl-PL', 'pt-PT']

/** Every language carries every key of the English reference: the type checker refuses a missing one. */
export const dictionaries: Record<SupportedLocale, Dictionary> = {
  'it-IT': itIT,
  'en-US': enUS,
  'de-DE': deDE,
  'es-ES': esES,
  'fr-FR': frFR,
  'nl-NL': nlNL,
  'pl-PL': plPL,
  'pt-PT': ptPT
}

/** `{count, plural, one {# file} few {# pliki} other {# files}}`: one level deep, `#` stands for the number. */
const PLURAL_PATTERN = /\{(\w+), plural,((?:\s*\w+ \{[^{}]*\})+)\s*\}/g
const PLURAL_BRANCH = /(\w+) \{([^{}]*)\}/g
const pluralRules = new Map<SupportedLocale, Intl.PluralRules>()

function pluralRule(locale: SupportedLocale): Intl.PluralRules {
  let rule = pluralRules.get(locale)
  if (!rule) {
    rule = new Intl.PluralRules(locale)
    pluralRules.set(locale, rule)
  }
  return rule
}

function selectPlurals(locale: SupportedLocale, template: string, params: Record<string, string>): string {
  return template.replace(PLURAL_PATTERN, (whole, token: string, branches: string) => {
    const value = params[token]
    if (value === undefined) {
      return whole
    }
    const forms = new Map([...branches.matchAll(PLURAL_BRANCH)].map(([, category, text]) => [category, text]))
    const number = Number(value)
    const category = Number.isFinite(number) ? pluralRule(locale).select(number) : 'other'
    return (forms.get(category) ?? forms.get('other') ?? '').replaceAll('#', value)
  })
}

export function t(locale: SupportedLocale, key: string, params?: Record<string, string>): string {
  const template = (dictionaries[locale] as Record<string, string>)[key] ?? (enUS as Record<string, string>)[key] ?? key

  if (!params) {
    return template
  }

  return Object.entries(params).reduce(
    (value, [token, replacement]) => value.replaceAll(`{${token}}`, replacement),
    selectPlurals(locale, template, params)
  )
}

/** The name of a language in that language, as it appears in a language menu. */
export function localeLabel(locale: SupportedLocale): string {
  const key = `locale_${locale.slice(0, 2)}` as keyof Dictionary
  return enUS[key] ?? locale
}
