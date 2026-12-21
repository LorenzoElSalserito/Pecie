/** `[[Title]]` or `[[Title|shown text]]`: a link from one page to another by its title. */
export const WIKI_LINK_PATTERN = /\[\[([^\]|\n]+)(?:\|([^\]\n]*))?\]\]/g

export type WikiLink = {
  /** The linked page's title as written. */
  target: string
  /** What the reader sees: the shown text, or the title when there is none. */
  label: string
}

export function parseWikiLink(match: RegExpMatchArray): WikiLink {
  const target = match[1].trim()
  const label = match[2]?.trim() || target
  return { target, label }
}

/** Matches fenced code blocks and inline code spans, which keep their text as written. */
const CODE_PATTERN = /(^|\n)(```|~~~)[^\n]*\n[\s\S]*?(\n\2[^\n]*(?=\n|$)|$)|`[^`\n]*`/g

/**
 * Replaces every `[[link]]` outside code with what the reader should see, for formats where a
 * link between pages has no meaning (a printed book, a Word file).
 */
export function wikiLinksToText(markdown: string): string {
  let result = ''
  let last = 0
  for (const code of markdown.matchAll(CODE_PATTERN)) {
    const start = code.index ?? 0
    result += replaceLinks(markdown.slice(last, start)) + code[0]
    last = start + code[0].length
  }
  return result + replaceLinks(markdown.slice(last))
}

function replaceLinks(text: string): string {
  return text.replace(WIKI_LINK_PATTERN, (...match) => parseWikiLink(match as unknown as RegExpMatchArray).label)
}
