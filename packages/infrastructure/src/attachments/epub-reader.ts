import type { AttachmentChapter } from '@pecie/schemas'

import { imageDataUrl, ImageBudget } from './image-data'
import { attribute, childElements, descendants, escapeHtml, firstChild, isElement, localName, parseXml, replaceHtmlEntities } from './xml'
import { resolveZipPath, ZipArchive, ZipFormatError } from './zip-archive'

/**
 * Reads an EPUB (2 or 3) into chapters of plain HTML, in reading order, titled from the book's table
 * of contents. Pictures are embedded as data URLs within a budget; scripts, styles and forms are
 * dropped here, and the renderer sanitizes the result again.
 */

const MAX_CHAPTERS = 1000

const VOID_ELEMENTS = new Set(['br', 'hr', 'img', 'wbr'])
/** Elements whose content is never shown. */
const DROPPED_ELEMENTS = new Set(['script', 'style', 'head', 'title', 'meta', 'link', 'form', 'input', 'button', 'select', 'textarea', 'iframe', 'object', 'embed', 'audio', 'video', 'canvas', 'svg', 'math'])
const KEPT_ATTRIBUTES = new Set(['href', 'src', 'alt', 'title', 'colspan', 'rowspan', 'lang'])

type EpubPreview = { chapters: AttachmentChapter[]; textContent: string }

type ManifestItem = { path: string; mediaType: string; properties: string }

export function readEpub(buffer: Buffer): EpubPreview {
  const zip = ZipArchive.open(buffer)
  const containerXml = zip.readText('META-INF/container.xml')
  const rootfile = containerXml ? descendants(parseXml(containerXml), 'rootfile')[0] : undefined
  const packagePath = rootfile ? attribute(rootfile, 'full-path') : null
  const packageXml = packagePath ? zip.readText(packagePath) : null
  if (!packagePath || !packageXml) {
    throw new ZipFormatError('EPUB package document is missing.')
  }

  const packageDocument = parseXml(packageXml)
  const manifest = new Map<string, ManifestItem>()
  for (const item of descendants(packageDocument, 'item')) {
    const id = attribute(item, 'id')
    const href = attribute(item, 'href')
    if (id && href) {
      manifest.set(id, {
        path: resolveZipPath(packagePath, href),
        mediaType: attribute(item, 'media-type') ?? '',
        properties: attribute(item, 'properties') ?? ''
      })
    }
  }

  const spine = descendants(packageDocument, 'spine')[0]
  const titles = readTableOfContents(zip, manifest, spine ? attribute(spine, 'toc') : null)
  const images = new ImageBudget()
  const chapters: AttachmentChapter[] = []
  const texts: string[] = []

  for (const itemref of spine ? childElements(spine, 'itemref').slice(0, MAX_CHAPTERS) : []) {
    const item = manifest.get(attribute(itemref, 'idref') ?? '')
    if (!item || !/x?html/.test(item.mediaType)) {
      continue
    }
    const source = zip.readText(item.path)
    if (!source) {
      continue
    }
    const body = descendants(parseXml(replaceHtmlEntities(source)), 'body')[0]
    if (!body) {
      continue
    }
    const htmlContent = renderChildren(body, { zip, chapterPath: item.path, images })
    const text = (body.textContent ?? '').replace(/\s+/g, ' ').trim()
    if (!text && !htmlContent.includes('<img')) {
      continue
    }
    chapters.push({ title: titles.get(item.path) ?? '', htmlContent })
    texts.push(text)
  }

  return { chapters, textContent: texts.join('\n\n') }
}

/** Maps chapter paths to their titles, from the EPUB 3 navigation document or the EPUB 2 NCX. */
function readTableOfContents(zip: ZipArchive, manifest: Map<string, ManifestItem>, ncxId: string | null): Map<string, string> {
  const titles = new Map<string, string>()
  const remember = (path: string, title: string): void => {
    const clean = title.replace(/\s+/g, ' ').trim()
    if (clean && !titles.has(path)) {
      titles.set(path, clean)
    }
  }

  const navItem = [...manifest.values()].find((item) => item.properties.split(/\s+/).includes('nav'))
  const navXml = navItem ? zip.readText(navItem.path) : null
  if (navItem && navXml) {
    const navs = descendants(parseXml(replaceHtmlEntities(navXml)), 'nav')
    const toc = navs.find((nav) => attribute(nav, 'type') === 'toc') ?? navs[0]
    for (const link of toc ? descendants(toc, 'a') : []) {
      const href = attribute(link, 'href')
      if (href) {
        remember(resolveZipPath(navItem.path, href), link.textContent ?? '')
      }
    }
  }

  const ncxItem = (ncxId ? manifest.get(ncxId) : undefined) ?? [...manifest.values()].find((item) => item.mediaType === 'application/x-dtbncx+xml')
  const ncxXml = ncxItem ? zip.readText(ncxItem.path) : null
  if (ncxItem && ncxXml) {
    for (const point of descendants(parseXml(ncxXml), 'navPoint')) {
      const label = firstChild(point, 'navLabel')
      const content = firstChild(point, 'content')
      const src = content ? attribute(content, 'src') : null
      if (label && src) {
        remember(resolveZipPath(ncxItem.path, src), label.textContent ?? '')
      }
    }
  }
  return titles
}

type RenderContext = { zip: ZipArchive; chapterPath: string; images: ImageBudget }

function renderChildren(node: Node, context: RenderContext): string {
  let html = ''
  for (let child = node.firstChild; child; child = child.nextSibling) {
    html += renderNode(child, context)
  }
  return html
}

function renderNode(node: Node, context: RenderContext): string {
  if (!isElement(node)) {
    return node.nodeType === 3 || node.nodeType === 4 ? escapeHtml(node.nodeValue ?? '') : ''
  }
  const name = localName(node).toLowerCase()
  if (DROPPED_ELEMENTS.has(name)) {
    return ''
  }

  const attributes: string[] = []
  for (let index = 0; index < node.attributes.length; index += 1) {
    const attr = node.attributes.item(index)
    if (!attr) continue
    const attrName = localName(attr).toLowerCase()
    if (!KEPT_ATTRIBUTES.has(attrName)) continue
    let value = attr.value
    if (attrName === 'src') {
      const data = context.zip.read(resolveZipPath(context.chapterPath, value))
      const dataUrl = data ? imageDataUrl(value, data, context.images) : null
      if (!dataUrl) {
        return attribute(node, 'alt') ? escapeHtml(attribute(node, 'alt') ?? '') : ''
      }
      value = dataUrl
    }
    if (attrName === 'href' && !/^(https?:|mailto:)/i.test(value)) {
      // Links between chapters have no target in a single-chapter view: keep only the text.
      continue
    }
    attributes.push(` ${attrName}="${escapeHtml(value)}"`)
  }

  const open = `<${name}${attributes.join('')}>`
  return VOID_ELEMENTS.has(name) ? open : `${open}${renderChildren(node, context)}</${name}>`
}
