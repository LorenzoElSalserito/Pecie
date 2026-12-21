import { attribute, childElements, descendants, escapeHtml, firstChild, isElement, localName, parseXml } from './xml'
import { readOdfInlineText } from './spreadsheet-reader'
import { ZipArchive, ZipFormatError } from './zip-archive'
import { imageDataUrl, ImageBudget } from './image-data'

/**
 * Converts an OpenDocument text file to plain HTML for the read-only viewer: headings, paragraphs,
 * bold/italic/underline from automatic styles, lists, tables, links, footnotes and embedded images.
 * The renderer sanitizes the result again before showing it.
 */

type TextStyle = { bold: boolean; italic: boolean; underline: boolean }

type OdtContext = {
  zip: ZipArchive
  styles: Map<string, TextStyle>
  notes: string[]
  images: ImageBudget
}

type OdtPreview = { htmlContent: string; textContent: string }

export function readOdt(buffer: Buffer): OdtPreview {
  const zip = ZipArchive.open(buffer)
  const contentXml = zip.readText('content.xml')
  if (!contentXml) {
    throw new ZipFormatError('Content part is missing.')
  }
  const content = parseXml(contentXml)
  // The body is `<office:body><office:text>`; tolerate a bare `<office:text>` root as minimal producers write.
  const body =
    descendants(content, 'text').find((element) => localName(element.parentNode as Node) === 'body') ??
    (localName(content.documentElement) === 'text' ? content.documentElement : undefined)
  if (!body) {
    return { htmlContent: '', textContent: '' }
  }

  const styles = readTextStyles(content)
  const stylesXml = zip.readText('styles.xml')
  if (stylesXml) {
    for (const [name, style] of readTextStyles(parseXml(stylesXml))) {
      if (!styles.has(name)) {
        styles.set(name, style)
      }
    }
  }

  const context: OdtContext = { zip, styles, notes: [], images: new ImageBudget() }
  const html = renderBlocks(body, context)
  const notes =
    context.notes.length > 0
      ? `<hr><ol class="document-notes">${context.notes.map((note) => `<li>${note}</li>`).join('')}</ol>`
      : ''
  return {
    htmlContent: html + notes,
    textContent: readOdtText(body)
  }
}

/** Plain text of the document body, one paragraph per line, for search and indexing. */
function readOdtText(body: Element): string {
  const lines: string[] = []
  const visit = (node: Element): void => {
    for (const child of childElements(node)) {
      const name = localName(child)
      if (name === 'p' || name === 'h') {
        const line = readOdfInlineText(child).trim()
        if (line) lines.push(line)
      } else {
        visit(child)
      }
    }
  }
  visit(body)
  return lines.join('\n')
}

function readTextStyles(document: Document): Map<string, TextStyle> {
  const styles = new Map<string, TextStyle>()
  const parents = new Map<string, string>()
  for (const style of descendants(document, 'style')) {
    const name = attribute(style, 'name')
    if (!name) {
      continue
    }
    const properties = firstChild(style, 'text-properties')
    const weight = properties ? attribute(properties, 'font-weight') : null
    const fontStyle = properties ? attribute(properties, 'font-style') : null
    const underline = properties ? attribute(properties, 'text-underline-style') : null
    styles.set(name, {
      bold: weight === 'bold' || Number(weight) >= 600,
      italic: fontStyle === 'italic' || fontStyle === 'oblique',
      underline: Boolean(underline) && underline !== 'none'
    })
    const parent = attribute(style, 'parent-style-name')
    if (parent) {
      parents.set(name, parent)
    }
  }
  // Inherit from parent styles one level at a time; ODF allows chains, so resolve up to a few levels.
  for (let pass = 0; pass < 4; pass += 1) {
    for (const [name, parent] of parents) {
      const own = styles.get(name)
      const inherited = styles.get(parent)
      if (own && inherited) {
        styles.set(name, {
          bold: own.bold || inherited.bold,
          italic: own.italic || inherited.italic,
          underline: own.underline || inherited.underline
        })
      }
    }
  }
  return styles
}

function renderBlocks(container: Element, context: OdtContext): string {
  let html = ''
  for (const child of childElements(container)) {
    html += renderBlock(child, context)
  }
  return html
}

function renderBlock(element: Element, context: OdtContext): string {
  switch (localName(element)) {
    case 'h': {
      const level = Math.min(Math.max(Number(attribute(element, 'outline-level') ?? '1'), 1), 6)
      return `<h${level}>${renderInline(element, context)}</h${level}>`
    }
    case 'p': {
      const inline = renderInline(element, context)
      return inline.trim() === '' ? '' : `<p>${wrapStyle(inline, context.styles.get(attribute(element, 'style-name') ?? ''))}</p>`
    }
    case 'list':
      return `<ul>${childElements(element)
        .filter((item) => ['list-item', 'list-header'].includes(localName(item)))
        .map((item) => `<li>${renderBlocks(item, context)}</li>`)
        .join('')}</ul>`
    case 'table':
      return renderTable(element, context)
    case 'section':
    case 'index-body':
    case 'table-of-content':
    case 'alphabetical-index':
    case 'bibliography':
      return renderBlocks(element, context)
    default:
      return ''
  }
}

function renderTable(table: Element, context: OdtContext): string {
  const rows: string[] = []
  const collect = (container: Element, header: boolean): void => {
    for (const child of childElements(container)) {
      const name = localName(child)
      if (name === 'table-header-rows') {
        collect(child, true)
      } else if (name === 'table-rows' || name === 'table-row-group') {
        collect(child, header)
      } else if (name === 'table-row') {
        const tag = header ? 'th' : 'td'
        const cells = childElements(child, 'table-cell').map((cell) => {
          const span = Number(attribute(cell, 'number-columns-spanned') ?? '1')
          const colspan = span > 1 ? ` colspan="${Math.min(span, 100)}"` : ''
          return `<${tag}${colspan}>${renderBlocks(cell, context)}</${tag}>`
        })
        rows.push(`<tr>${cells.join('')}</tr>`)
      }
    }
  }
  collect(table, false)
  return `<table>${rows.join('')}</table>`
}

function renderInline(node: Node, context: OdtContext): string {
  let html = ''
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (!isElement(child)) {
      html += escapeHtml(child.nodeValue ?? '')
      continue
    }
    switch (localName(child)) {
      case 'span':
        html += wrapStyle(renderInline(child, context), context.styles.get(attribute(child, 'style-name') ?? ''))
        break
      case 'a': {
        const href = attribute(child, 'href') ?? ''
        const inner = renderInline(child, context)
        html += /^(https?:|mailto:)/i.test(href) ? `<a href="${escapeHtml(href)}">${inner}</a>` : inner
        break
      }
      case 's':
        html += ' '.repeat(Math.min(Number(attribute(child, 'c') ?? '1'), 100))
        break
      case 'tab':
        html += '\t'
        break
      case 'line-break':
        html += '<br>'
        break
      case 'note': {
        const noteBody = firstChild(child, 'note-body')
        if (noteBody) {
          context.notes.push(renderBlocks(noteBody, context))
          html += `<sup>${context.notes.length}</sup>`
        }
        break
      }
      case 'frame':
        html += renderFrame(child, context)
        break
      case 'annotation':
      case 'bookmark':
      case 'bookmark-start':
      case 'bookmark-end':
      case 'soft-page-break':
        break
      default:
        html += renderInline(child, context)
    }
  }
  return html
}

function renderFrame(frame: Element, context: OdtContext): string {
  const image = firstChild(frame, 'image')
  if (image) {
    const href = attribute(image, 'href') ?? ''
    const data = href && !/^[a-z]+:/i.test(href) ? context.zip.read(href) : null
    const source = data ? imageDataUrl(href, data, context.images) : null
    const title = firstChild(frame, 'desc') ?? firstChild(frame, 'title')
    const alt = escapeHtml(title?.textContent ?? '')
    return source ? `<img src="${source}" alt="${alt}">` : ''
  }
  const textBox = firstChild(frame, 'text-box')
  return textBox ? renderBlocks(textBox, context) : ''
}

function wrapStyle(html: string, style: TextStyle | undefined): string {
  if (!style) {
    return html
  }
  let result = html
  if (style.underline) result = `<u>${result}</u>`
  if (style.italic) result = `<em>${result}</em>`
  if (style.bold) result = `<strong>${result}</strong>`
  return result
}
