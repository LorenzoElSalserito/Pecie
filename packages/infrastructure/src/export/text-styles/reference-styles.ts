import type { ProjectTextStyle, TextStyleBorder, TextStyleLook } from '@pecie/schemas'

import { editZipEntry } from './zip-entry'

/**
 * Adds the named styles to the reference document of a DOCX or ODT export, unless it already has a style with that
 * name: then the document decides how it looks. Returns the name the exported text must use for each style id.
 */
export function addStylesToReference(
  format: 'docx' | 'odt',
  reference: Buffer,
  styles: readonly ProjectTextStyle[]
): { reference: Buffer; names: Record<string, string> } {
  const names: Record<string, string> = {}
  const add = format === 'docx' ? addWordStyles : addOpenDocumentStyles
  return {
    reference: editZipEntry(reference, format === 'docx' ? 'word/styles.xml' : 'styles.xml', (xml) => add(xml, styles, names)),
    names
  }
}

const escapeXml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const unescapeXml = (text: string): string =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')

const sameName = (left: string, right: string): boolean => left.toLowerCase() === right.toLowerCase()
const attribute = (tag: string, name: string): string | undefined => {
  const match = new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`).exec(tag)
  return match ? unescapeXml(match[1] ?? match[2] ?? '') : undefined
}
const twips = (millimetres: number): number => Math.round((millimetres * 1440) / 25.4)
/** `#abc` as `AABBCC`. */
const hex = (color: string): string =>
  (color.length === 4 ? [...color.slice(1)].map((digit) => digit + digit).join('') : color.slice(1)).toUpperCase()
const present = (parts: (string | false | undefined)[]): string => parts.filter(Boolean).join('')

type KnownStyle = { id: string; name: string; type: string }

function addWordStyles(xml: string, styles: readonly ProjectTextStyle[], names: Record<string, string>): string {
  const known: KnownStyle[] = [...xml.matchAll(/<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g)].map(([, tag = '', body = '']) => ({
    id: attribute(tag, 'w:styleId') ?? '',
    type: attribute(tag, 'w:type') ?? 'paragraph',
    name: attribute(/<w:name\b[^>]*>/.exec(body)?.[0] ?? '', 'w:val') ?? ''
  }))
  const typeOf = (style: ProjectTextStyle): string => (style.kind === 'paragraph' ? 'paragraph' : 'character')
  const existing = (style: ProjectTextStyle): KnownStyle | undefined =>
    known.find((entry) => sameName(entry.name, style.name) && entry.type === typeOf(style))
  const wordId = (style: ProjectTextStyle): string => existing(style)?.id ?? `Pecie-${style.id}`
  const has = (id: string): boolean => known.some((entry) => entry.id === id)

  const added = styles.flatMap((style) => {
    const own = existing(style)
    if (own) {
      names[style.id] = own.name
      return []
    }
    // A name belongs to one style, whatever its type.
    const name = known.some((entry) => sameName(entry.name, style.name)) ? `${style.name} (${typeOf(style)})` : style.name
    names[style.id] = name
    const next = styles.find((entry) => entry.id === style.next)
    const base = style.kind === 'paragraph' ? 'BodyText' : 'BodyTextChar'
    return [
      present([
        `<w:style w:type="${typeOf(style)}" w:customStyle="1" w:styleId="Pecie-${style.id}">`,
        `<w:name w:val="${escapeXml(name)}"/>`,
        has(base) && `<w:basedOn w:val="${base}"/>`,
        next && `<w:next w:val="${escapeXml(wordId(next))}"/>`,
        '<w:qFormat/>',
        style.kind === 'paragraph' && wordParagraph(style.look),
        wordText(style.look),
        '</w:style>'
      ])
    ]
  })
  return insertBefore(xml, '</w:styles>', added)
}

function wordParagraph(look: TextStyleLook): string {
  const borderColor = (line: TextStyleBorder): string => {
    const color = line.color ?? look.color
    return color ? hex(color) : 'auto'
  }
  const border = (side: 'top' | 'bottom', line: TextStyleBorder | undefined): string | undefined =>
    line &&
    `<w:${side} w:val="single" w:sz="${Math.min(96, Math.max(2, Math.round((line.width * 72 * 8) / 25.4)))}" w:space="4" w:color="${borderColor(line)}"/>`
  const borders = present([border('top', look.borderTop), border('bottom', look.borderBottom)])
  const spacing = present([
    look.spaceBefore !== undefined && ` w:before="${twips(look.spaceBefore)}"`,
    look.spaceAfter !== undefined && ` w:after="${twips(look.spaceAfter)}"`,
    look.lineHeight !== undefined && ` w:line="${Math.round(look.lineHeight * 240)}" w:lineRule="auto"`
  ])
  const first = look.indentFirstLine
  const indent = present([
    look.indentLeft !== undefined && ` w:left="${twips(look.indentLeft)}"`,
    look.indentRight !== undefined && ` w:right="${twips(look.indentRight)}"`,
    first !== undefined && (first < 0 ? ` w:hanging="${twips(-first)}"` : ` w:firstLine="${twips(first)}"`)
  ])
  // Word wants these in this order.
  const properties = present([
    look.keepWithNext && '<w:keepNext/>',
    look.keepTogether && '<w:keepLines/>',
    borders && `<w:pBdr>${borders}</w:pBdr>`,
    look.background && `<w:shd w:val="clear" w:color="auto" w:fill="${hex(look.background)}"/>`,
    spacing && `<w:spacing${spacing}/>`,
    indent && `<w:ind${indent}/>`,
    look.align && `<w:jc w:val="${look.align === 'justify' ? 'both' : look.align}"/>`
  ])
  return properties && `<w:pPr>${properties}</w:pPr>`
}

function wordText(look: TextStyleLook): string {
  const font = look.fontFamily && escapeXml(look.fontFamily)
  const toggle = (tag: string, on: boolean | undefined): string | undefined =>
    on === undefined ? undefined : `<w:${tag}${on ? '' : ' w:val="0"'}/>`
  const bold = look.fontWeight === undefined ? undefined : look.fontWeight >= 600
  const size = look.fontSize && Math.round(look.fontSize * 2)
  const properties = present([
    font && `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>`,
    toggle('b', bold),
    toggle('bCs', bold),
    toggle('i', look.italic),
    toggle('iCs', look.italic),
    toggle('caps', look.uppercase),
    look.color && `<w:color w:val="${hex(look.color)}"/>`,
    look.letterSpacing !== undefined && `<w:spacing w:val="${Math.round(look.letterSpacing * 20)}"/>`,
    size ? `<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>` : undefined,
    look.background && `<w:shd w:val="clear" w:color="auto" w:fill="${hex(look.background)}"/>`
  ])
  return properties && `<w:rPr>${properties}</w:rPr>`
}

function addOpenDocumentStyles(xml: string, styles: readonly ProjectTextStyle[], names: Record<string, string>): string {
  const known: KnownStyle[] = [...xml.matchAll(/<style:style\b[^>]*>/g)].map(([tag]) => {
    const id = attribute(tag, 'style:name') ?? ''
    return {
      id,
      type: attribute(tag, 'style:family') ?? '',
      name: attribute(tag, 'style:display-name') ?? id.replace(/_([0-9a-f]+)_/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    }
  })
  const existing = (style: ProjectTextStyle): KnownStyle | undefined =>
    known.find((entry) => sameName(entry.name, style.name) && entry.type === style.kind)
  for (const style of styles) names[style.id] = existing(style)?.id ?? `Pecie_${style.id}`

  const added = styles
    .filter((style) => !existing(style))
    .map((style) => {
      const next = style.next && names[style.next]
      const paragraph = style.kind === 'paragraph'
      return present([
        `<style:style style:name="Pecie_${style.id}" style:display-name="${escapeXml(style.name)}" style:family="${style.kind}"`,
        paragraph && known.some((entry) => entry.id === 'Text_20_body') && ' style:parent-style-name="Text_20_body"',
        next && ` style:next-style-name="${escapeXml(next)}"`,
        ` style:class="${paragraph ? 'text' : 'extra'}">`,
        paragraph && openDocumentParagraph(style.look),
        openDocumentText(style.look),
        '</style:style>'
      ])
    })
  return insertBefore(xml, '</office:styles>', added)
}

function openDocumentParagraph(look: TextStyleLook): string {
  const mm = (name: string, value: number | undefined): string | undefined =>
    value === undefined ? undefined : ` ${name}="${value}mm"`
  const border = (side: string, line: TextStyleBorder | undefined): string | undefined =>
    line && ` fo:border-${side}="${line.width}mm solid #${hex(line.color ?? look.color ?? '#000')}" fo:padding-${side}="1.5mm"`
  const align = look.align && { left: 'start', right: 'end', center: 'center', justify: 'justify' }[look.align]
  const properties = present([
    mm('fo:margin-top', look.spaceBefore),
    mm('fo:margin-bottom', look.spaceAfter),
    mm('fo:margin-left', look.indentLeft),
    mm('fo:margin-right', look.indentRight),
    mm('fo:text-indent', look.indentFirstLine),
    look.lineHeight !== undefined && ` fo:line-height="${Math.round(look.lineHeight * 100)}%"`,
    align && ` fo:text-align="${align}"`,
    look.keepWithNext && ' fo:keep-with-next="always"',
    look.keepTogether && ' fo:keep-together="always"',
    look.background && ` fo:background-color="#${hex(look.background)}"`,
    border('top', look.borderTop),
    border('bottom', look.borderBottom)
  ])
  return properties && `<style:paragraph-properties${properties}/>`
}

function openDocumentText(look: TextStyleLook): string {
  const properties = present([
    look.fontFamily && ` fo:font-family="${escapeXml(`'${look.fontFamily}'`)}"`,
    look.fontSize !== undefined && ` fo:font-size="${look.fontSize}pt"`,
    look.fontWeight !== undefined && ` fo:font-weight="${look.fontWeight >= 600 ? 'bold' : 'normal'}"`,
    look.italic !== undefined && ` fo:font-style="${look.italic ? 'italic' : 'normal'}"`,
    look.uppercase !== undefined && ` fo:text-transform="${look.uppercase ? 'uppercase' : 'none'}"`,
    look.letterSpacing !== undefined && ` fo:letter-spacing="${look.letterSpacing}pt"`,
    look.color && ` fo:color="#${hex(look.color)}"`,
    look.background && ` fo:background-color="#${hex(look.background)}"`
  ])
  return properties && `<style:text-properties${properties}/>`
}

function insertBefore(xml: string, closing: string, added: readonly string[]): string {
  const index = xml.lastIndexOf(closing)
  if (index === -1) throw new Error('The reference document has no styles.')
  return xml.slice(0, index) + added.join('') + xml.slice(index)
}
