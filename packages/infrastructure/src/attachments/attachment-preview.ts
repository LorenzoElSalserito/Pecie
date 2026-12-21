import mammoth from 'mammoth'

import type { AttachmentPreviewResponse } from '@pecie/schemas'

import { readEpub } from './epub-reader'
import { imageDataUrl, imageMimeType, MAX_IMAGE_BYTES } from './image-data'
import { readOdt } from './odt-reader'
import { extractPdfText } from './pdf-text'
import { readOdp, readPptx, readSlidesText } from './presentation-reader'
import { readRtfText } from './rtf-reader'
import { readDelimited, readOds, readSpreadsheetText, readXlsx } from './spreadsheet-reader'

type AttachmentPreview = AttachmentPreviewResponse['preview']

/** Plain-text formats shown as they are. */
const TEXT_EXTENSIONS = new Set(['txt', 'md', 'markdown', 'json', 'yaml', 'yml', 'xml', 'jats', 'tei', 'tex', 'latex', 'rst', 'log', 'bib', 'ris'])
const DELIMITED_EXTENSIONS = new Set(['csv', 'tsv'])
const HTML_EXTENSIONS = new Set(['html', 'htm', 'xhtml'])

/** Pages read for the preview's text excerpt; the renderer draws the PDF itself from the file's bytes. */
const PDF_PREVIEW_TEXT_PAGES = 5

type ReadBuffer = () => Promise<Buffer>

/**
 * Builds the read-only preview of an attachment. A known format that fails to parse returns its kind
 * with `error: 'unreadable'`, so the viewer can say what went wrong instead of claiming the format is unknown.
 */
export async function buildAttachmentPreview(extension: string, readBuffer: ReadBuffer): Promise<AttachmentPreview> {
  const ext = extension.toLowerCase()
  const unreadable = (kind: AttachmentPreview['kind']): AttachmentPreview => ({ kind, error: 'unreadable' })

  if (ext === 'pdf') {
    const buffer = await readBuffer()
    return {
      kind: 'pdf',
      textContent: await extractPdfText(buffer, PDF_PREVIEW_TEXT_PAGES).catch(() => '')
    }
  }

  if (imageMimeType(`file.${ext}`)) {
    const buffer = await readBuffer()
    if (buffer.length > MAX_IMAGE_BYTES) {
      return { kind: 'image', error: 'too-large' }
    }
    const dataUrl = imageDataUrl(`file.${ext}`, buffer)
    return dataUrl ? { kind: 'image', imageDataUrl: dataUrl } : unreadable('image')
  }

  try {
    switch (ext) {
      case 'epub': {
        const book = readEpub(await readBuffer())
        return { kind: 'epub', chapters: book.chapters, textContent: book.textContent }
      }
      case 'docx': {
        const buffer = await readBuffer()
        const [html, text] = await Promise.all([
          mammoth.convertToHtml({ buffer }).then((result) => result.value),
          mammoth.extractRawText({ buffer }).then((result) => result.value)
        ])
        return { kind: 'html', htmlContent: html, textContent: text }
      }
      case 'odt': {
        const document = readOdt(await readBuffer())
        return { kind: 'html', htmlContent: document.htmlContent, textContent: document.textContent }
      }
      case 'rtf':
        return { kind: 'text', textContent: readRtfText((await readBuffer()).toString('latin1')) }
      case 'xlsx':
      case 'xlsm': {
        const sheets = readXlsx(await readBuffer())
        return { kind: 'sheet', sheets, textContent: readSpreadsheetText(sheets) }
      }
      case 'ods': {
        const sheets = readOds(await readBuffer())
        return { kind: 'sheet', sheets, textContent: readSpreadsheetText(sheets) }
      }
      case 'pptx': {
        const slides = readPptx(await readBuffer())
        return { kind: 'slides', slides, textContent: readSlidesText(slides) }
      }
      case 'odp': {
        const slides = readOdp(await readBuffer())
        return { kind: 'slides', slides, textContent: readSlidesText(slides) }
      }
    }
  } catch {
    return unreadable(knownKind(ext))
  }

  if (DELIMITED_EXTENSIONS.has(ext)) {
    const text = (await readBuffer()).toString('utf8')
    const sheets = readDelimited(text, ext)
    return { kind: 'sheet', sheets, textContent: readSpreadsheetText(sheets) }
  }

  if (HTML_EXTENSIONS.has(ext)) {
    const htmlContent = (await readBuffer()).toString('utf8')
    return { kind: 'html', htmlContent, textContent: stripHtml(htmlContent) }
  }

  if (TEXT_EXTENSIONS.has(ext)) {
    return { kind: 'text', textContent: (await readBuffer()).toString('utf8').replace(/^\uFEFF/, '') }
  }

  return { kind: 'unsupported' }
}

function knownKind(ext: string): AttachmentPreview['kind'] {
  switch (ext) {
    case 'epub':
      return 'epub'
    case 'docx':
    case 'odt':
      return 'html'
    case 'xlsx':
    case 'xlsm':
    case 'ods':
      return 'sheet'
    case 'pptx':
    case 'odp':
      return 'slides'
    default:
      return 'text'
  }
}

/** Searchable text of an attachment, for the project index. Empty when the format has no text. */
export async function extractAttachmentText(extension: string, readBuffer: ReadBuffer): Promise<string> {
  const ext = extension.toLowerCase()
  if (ext === 'pdf') {
    return extractPdfText(await readBuffer())
  }
  if (ext === 'docx') {
    return mammoth.extractRawText({ buffer: await readBuffer() }).then((result) => result.value)
  }
  if (imageMimeType(`file.${ext}`)) {
    return ''
  }
  const preview = await buildAttachmentPreview(ext, readBuffer)
  return preview.textContent ?? ''
}

function stripHtml(value: string): string {
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
