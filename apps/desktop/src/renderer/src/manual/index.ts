import type { SupportedLocale } from '@pecie/schemas'

import { t } from '../i18n'
import { manualDeDE } from './de-DE'
import { manualEnUS } from './en-US'
import { manualEsES } from './es-ES'
import { manualFrFR } from './fr-FR'
import { manualItIT } from './it-IT'
import { manualNlNL } from './nl-NL'
import { manualPlPL } from './pl-PL'
import { manualPtPT } from './pt-PT'
import { UI_LABEL_TOKEN, type ManualContent } from './structure'

export const manuals: Record<SupportedLocale, ManualContent> = {
  'it-IT': manualItIT,
  'en-US': manualEnUS,
  'de-DE': manualDeDE,
  'es-ES': manualEsES,
  'fr-FR': manualFrFR,
  'nl-NL': manualNlNL,
  'pl-PL': manualPlPL,
  'pt-PT': manualPtPT
}

export function getManual(locale: SupportedLocale): ManualContent {
  return manuals[locale] ?? manualEnUS
}

export type ManualTextPart = { kind: 'text'; text: string } | { kind: 'ui'; text: string }

/** Splits a manual sentence into plain text and the names of interface controls, in the interface language. */
export function manualTextParts(locale: SupportedLocale, text: string): ManualTextPart[] {
  const parts: ManualTextPart[] = []
  let last = 0
  for (const match of text.matchAll(UI_LABEL_TOKEN)) {
    const index = match.index ?? 0
    if (index > last) parts.push({ kind: 'text', text: text.slice(last, index) })
    parts.push({ kind: 'ui', text: t(locale, match[1] ?? '') })
    last = index + match[0].length
  }
  if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) })
  return parts
}

/** The sentence as plain text, with control names filled in: used to search the manual. */
export function manualPlainText(locale: SupportedLocale, text: string): string {
  return manualTextParts(locale, text)
    .map((part) => part.text)
    .join('')
}
