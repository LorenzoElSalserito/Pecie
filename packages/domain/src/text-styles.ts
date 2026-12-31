import type { ProjectTextStyle, TextStyleLook } from '@pecie/schemas'

import { FONT_CLASS_PREFIX } from './inline-fonts'

/**
 * Text with a named style or its own font, in Pandoc's attribute syntax:
 *
 *   [some words]{.id}     inside a paragraph
 *   ::: {.id}             one or more whole paragraphs
 *   ...
 *   :::
 *
 * Marks can be nested, so they are matched by counting instead of by one expression.
 */

export type MarkedText = { raw: string; id: string; body: string }

const CLASS_ONLY = String.raw`\{\.([a-z][a-z0-9-]*)\}`
const BLOCK_OPENING = new RegExp(`^::: ?${CLASS_ONLY}[ \\t]*$`)
const ANY_OPENING = /^:{3,}[ \t]*(?:\{[^}]*\}|[^\s{}:]+)[ \t]*:*[ \t]*$/
const CLOSING = /^:{3,}[ \t]*$/
const CODE_FENCE = /^ {0,3}(`{3,}|~{3,})/
const CLASS_AT_START = new RegExp(`^${CLASS_ONLY}`)

/** Tells, line by line, which lines are inside a fenced code block, where marks are only text. */
function codeLineReader(): (line: string) => boolean {
  let fence: string | null = null
  return (line) => {
    const mark = CODE_FENCE.exec(line)?.[1]
    if (fence !== null) {
      if (mark && mark[0] === fence[0] && mark.length >= fence.length && line.trim() === mark) fence = null
      return true
    }
    if (mark) fence = mark
    return mark !== undefined
  }
}

type Block = { id: string; first: number; last: number }

/** Every closed block of lines with a class of its own; an outer block comes before the ones inside it. */
function markedBlocks(lines: readonly string[]): Block[] {
  const blocks: Block[] = []
  const open: { id: string | undefined; first: number }[] = []
  const isCode = codeLineReader()
  lines.forEach((line, index) => {
    if (isCode(line)) return
    if (ANY_OPENING.test(line)) open.push({ id: BLOCK_OPENING.exec(line)?.[1], first: index })
    else if (CLOSING.test(line)) {
      const start = open.pop()
      if (start?.id !== undefined) blocks.push({ id: start.id, first: start.first, last: index })
    }
  })
  return blocks.sort((left, right) => left.first - right.first)
}

/** The block of marked paragraphs the text begins with. */
export function markedBlockAtStart(source: string): MarkedText | undefined {
  const firstLine = source.slice(0, source.indexOf('\n') === -1 ? undefined : source.indexOf('\n'))
  if (!BLOCK_OPENING.test(firstLine)) return undefined
  const lines = source.split('\n')
  const block = markedBlocks(lines).find((entry) => entry.first === 0)
  if (!block) return undefined
  const raw = lines.slice(0, block.last + 1).join('\n')
  return {
    raw: source.length > raw.length ? `${raw}\n` : raw,
    id: block.id,
    body: lines.slice(1, block.last).join('\n')
  }
}

/** The marked words the text begins with. */
export function markedSpanAtStart(source: string): MarkedText | undefined {
  if (source[0] !== '[') return undefined
  let depth = 0
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (character === '\n') return undefined
    if (character === '\\') index += 1
    else if (character === '[') depth += 1
    else if (character === ']') {
      depth -= 1
      if (depth > 0) continue
      const mark = CLASS_AT_START.exec(source.slice(index + 1))
      return mark && index > 1
        ? { raw: source.slice(0, index + 1 + mark[0].length), id: mark[1]!, body: source.slice(1, index) }
        : undefined
    }
  }
  return undefined
}

/** The text without the marks of styles and fonts, to count its words and for exports that cannot show them. Code stays as written. */
export function stripTextMarks(markdown: string): string {
  const lines = markdown.split('\n')
  const marks = new Set(markedBlocks(lines).flatMap((block) => [block.first, block.last]))
  const isCode = codeLineReader()
  return lines
    .flatMap((line, index) => {
      if (isCode(line)) return [line]
      return marks.has(index) ? [] : [unwrapSpans(line)]
    })
    .join('\n')
}

/** Words of a page as Pecie counts them everywhere: the marks of styles and fonts are not words. */
export function countWords(markdown: string): number {
  return stripTextMarks(markdown).split(/\s+/).filter(Boolean).length
}

function unwrapSpans(line: string): string {
  if (!line.includes(']{.')) return line
  let result = ''
  for (let index = 0; index < line.length; ) {
    const span = markedSpanAtStart(line.slice(index))
    result += span ? unwrapSpans(span.body) : line[index]
    index += span ? span.raw.length : 1
  }
  return result
}

const isStyle = (id: string): boolean => !id.startsWith(FONT_CLASS_PREFIX)

/** Which of these styles a document uses, also when the class was written by hand among other attributes. */
export function textStylesUsedIn<Style extends { id: string }>(markdown: string, styles: readonly Style[]): Style[] {
  return styles.filter((style) => new RegExp(`\\{[^}\\n]*\\.${style.id}(?=[\\s}])`).test(markdown))
}

export type StyledLines = {
  /** Zero-based lines to replace, both included. */
  firstLine: number
  lastLine: number
  lines: string[]
  /** Where the writer goes on, counted from the first replaced line, at the end of that line. */
  cursorLine: number
}

/**
 * Gives a style to the whole paragraphs the lines from `first` to `last` touch; `null` takes it away. A paragraph
 * inside a styled block changes together with its block, so a block never ends up inside another.
 */
export function applyParagraphStyle(document: string, first: number, last: number, id: string | null): StyledLines {
  const lines = document.split('\n')
  const isBreak = (index: number): boolean => {
    const line = lines[index]
    return line === undefined || line.trim() === '' || ANY_OPENING.test(line) || CLOSING.test(line)
  }
  let from = first
  let to = last
  if (!isBreak(from)) while (!isBreak(from - 1)) from -= 1
  if (!isBreak(to)) while (!isBreak(to + 1)) to += 1

  const dropped = new Set<number>()
  for (const block of markedBlocks(lines)) {
    if (!isStyle(block.id) || block.last < from || block.first > to) continue
    from = Math.min(from, block.first)
    to = Math.max(to, block.last)
    dropped.add(block.first).add(block.last)
  }

  const body = lines.slice(from, to + 1).filter((_, index) => !dropped.has(from + index))
  while (body.length > 1 && body[0]?.trim() === '') body.shift()
  while (body.length > 1 && body.at(-1)?.trim() === '') body.pop()
  if (id === null) return { firstLine: from, lastLine: to, lines: body, cursorLine: body.length - 1 }

  // Pandoc reads a block only when an empty line parts it from the text around it.
  const before = from > 0 && lines[from - 1]?.trim() !== '' ? [''] : []
  const after = to < lines.length - 1 && lines[to + 1]?.trim() !== '' ? [''] : []
  return {
    firstLine: from,
    lastLine: to,
    lines: [...before, `::: {.${id}}`, ...body, ':::', ...after],
    cursorLine: before.length + body.length
  }
}

export type StyledWords = { start: number; end: number; text: string; selectionStart: number; selectionEnd: number }

/**
 * Gives a style to the words of a line between two offsets, or takes it away with `null`. Without a selection it is
 * the word at the cursor; inside words that already have a style, those words.
 */
export function applyWordStyle(
  line: string,
  start: number,
  end: number,
  id: string | null,
  placeholder: string
): StyledWords | undefined {
  for (let index = 0; index <= start && index < line.length; index += 1) {
    const span = markedSpanAtStart(line.slice(index))
    if (!span) continue
    if (isStyle(span.id) && index + span.raw.length >= end) return styledWords(index, index + span.raw.length, span.body, id)
    if (isStyle(span.id)) index += span.raw.length - 1
  }
  if (id === null) return undefined
  let from = start
  let to = end
  if (from === to) {
    while (from > 0 && /[\p{L}\p{N}'’_-]/u.test(line[from - 1]!)) from -= 1
    while (to < line.length && /[\p{L}\p{N}'’_-]/u.test(line[to]!)) to += 1
  }
  return styledWords(from, to, line.slice(from, to) || placeholder, id)
}

function styledWords(start: number, end: number, words: string, id: string | null): StyledWords {
  const text = id === null ? words : `[${words}]{.${id}}`
  const selectionStart = start + (id === null ? 0 : 1)
  return { start, end, text, selectionStart, selectionEnd: selectionStart + words.length }
}

const cssString = (value: string): string => `'${value.replace(/[\\']/g, '\\$&')}'`

/**
 * Stylesheet of the named styles. The look goes on each paragraph of a block, over what a theme says of paragraphs;
 * lists and quotations inside it keep their own.
 *
 * @param selector finds text of a style; by default its class
 * @param colors false where the page has colours of its own, such as a dark one
 */
export function textStyleCss(
  styles: readonly Pick<ProjectTextStyle, 'id' | 'kind' | 'look'>[],
  options: { selector?: (id: string) => string; colors?: boolean; fontFamily?: (family: string) => string } = {}
): string {
  const { selector = (id) => `.${id}`, colors = true, fontFamily = cssString } = options
  return styles
    .map(({ id, kind, look }) => {
      const target = selector(id)
      const targets = kind === 'text' ? target : `${target} > p, ${target} > [class*="font"] > p`
      const rules = lookRules(look, colors, fontFamily)
      return rules.length > 0 ? `${targets} { ${rules.join('; ')}; }\n` : ''
    })
    .join('')
}

function lookRules(look: TextStyleLook, colors: boolean, fontFamily: (family: string) => string): string[] {
  const rules: string[] = []
  const add = (property: string, value: string | number | undefined, unit = ''): void => {
    if (value !== undefined) rules.push(`${property}: ${value}${unit}`)
  }
  add('font-family', look.fontFamily === undefined ? undefined : fontFamily(look.fontFamily))
  add('font-size', look.fontSize, 'pt')
  add('font-weight', look.fontWeight)
  if (look.italic !== undefined) add('font-style', look.italic ? 'italic' : 'normal')
  if (look.uppercase !== undefined) add('text-transform', look.uppercase ? 'uppercase' : 'none')
  add('letter-spacing', look.letterSpacing, 'pt')
  if (colors) {
    add('color', look.color)
    add('background', look.background)
  }
  add('line-height', look.lineHeight)
  add('text-align', look.align)
  add('margin-top', look.spaceBefore, 'mm')
  add('margin-bottom', look.spaceAfter, 'mm')
  add('margin-left', look.indentLeft, 'mm')
  add('margin-right', look.indentRight, 'mm')
  add('text-indent', look.indentFirstLine, 'mm')
  if (look.keepWithNext) add('break-after', 'avoid')
  if (look.keepTogether) add('break-inside', 'avoid')
  for (const [side, border] of [
    ['top', look.borderTop],
    ['bottom', look.borderBottom]
  ] as const) {
    if (!border) continue
    add(`border-${side}`, `${border.width}mm solid ${colors ? (border.color ?? 'currentColor') : 'currentColor'}`)
    add(`padding-${side}`, 1.5, 'mm')
  }
  return rules
}
