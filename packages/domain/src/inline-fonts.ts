/**
 * A part of a document can have its own font, as in a word processor. It is written with Pandoc's
 * own attribute syntax, so exports understand it without a filter:
 *
 *   [some words]{.font-lora}            inside a paragraph
 *   ::: {.font-lora}                    one or more whole paragraphs
 *   ...
 *   :::
 *
 * The class names a font of the bundled catalog by id.
 */

export const FONT_CLASS_PREFIX = 'font-'

const WHOLE_SPAN = /^\[((?:\\.|[^\]\\\n])+)\]\{\.font-[a-z0-9-]+\}$/
const WHOLE_BLOCK = /^::: ?\{\.font-[a-z0-9-]+\}[ \t]*\n([\s\S]*?)\n:::[ \t]*$/

/** Removes a font already applied to exactly this text, so a new choice replaces it. */
export function stripFont(text: string): string {
  return WHOLE_BLOCK.exec(text)?.[1] ?? WHOLE_SPAN.exec(text)?.[1] ?? text
}

/**
 * The selected text with a font applied; `null` gives it back the default font.
 * A selection over more than one line becomes a block, anything shorter a span.
 */
export function applyFont(text: string, fontId: string | null): string {
  const plain = stripFont(text)
  if (!fontId) {
    return plain
  }
  return plain.includes('\n') ? `::: {.${FONT_CLASS_PREFIX}${fontId}}\n${plain}\n:::` : `[${plain}]{.${FONT_CLASS_PREFIX}${fontId}}`
}

/** Ids of the fonts a document asks for, in order of first use. */
export function fontIdsUsedIn(markdown: string): string[] {
  const ids = [...markdown.matchAll(/\{\.font-([a-z0-9-]+)\}/g)].map((match) => match[1] ?? '')
  return [...new Set(ids)].filter(Boolean)
}
