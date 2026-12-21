import type { AttachmentSlide } from '@pecie/schemas'

import { readOdfInlineText } from './spreadsheet-reader'
import { attribute, childElements, descendants, firstDescendant, parseXml, prefixedAttribute, textContent } from './xml'
import { resolveZipPath, ZipArchive, ZipFormatError } from './zip-archive'

/** Slide text only: layout, pictures and animations stay in the original file. */
const MAX_SLIDES = 500

const TITLE_PLACEHOLDERS = new Set(['title', 'ctrTitle'])

export function readPptx(buffer: Buffer): AttachmentSlide[] {
  const zip = ZipArchive.open(buffer)
  const presentationXml = zip.readText('ppt/presentation.xml')
  if (!presentationXml) {
    throw new ZipFormatError('Presentation part is missing.')
  }
  const relationships = new Map<string, string>()
  const relsXml = zip.readText('ppt/_rels/presentation.xml.rels')
  if (relsXml) {
    for (const relationship of descendants(parseXml(relsXml), 'Relationship')) {
      const id = attribute(relationship, 'Id')
      const target = attribute(relationship, 'Target')
      if (id && target) {
        relationships.set(id, resolveZipPath('ppt/presentation.xml', target))
      }
    }
  }

  const slides: AttachmentSlide[] = []
  for (const slideId of descendants(parseXml(presentationXml), 'sldId').slice(0, MAX_SLIDES)) {
    const target = relationships.get(prefixedAttribute(slideId, 'id') ?? '')
    const slideXml = target ? zip.readText(target) : null
    slides.push(slideXml ? readPptxSlide(parseXml(slideXml)) : { title: '', paragraphs: [] })
  }
  return slides
}

function readPptxSlide(slide: Document): AttachmentSlide {
  let title = ''
  const paragraphs: string[] = []
  for (const shape of descendants(slide, 'sp')) {
    const placeholder = firstDescendant(shape, 'ph')
    const isTitle = placeholder !== null && TITLE_PLACEHOLDERS.has(attribute(placeholder, 'type') ?? '')
    const body = firstDescendant(shape, 'txBody')
    if (!body) {
      continue
    }
    const lines = childElements(body, 'p')
      .map((paragraph) =>
        descendants(paragraph, 't')
          .map(textContent)
          .join('')
          .trim()
      )
      .filter(Boolean)
    if (isTitle && !title) {
      title = lines.join(' ')
    } else {
      paragraphs.push(...lines)
    }
  }
  // Tables on slides keep their cell text, row by row.
  for (const row of descendants(slide, 'tr')) {
    const cells = childElements(row, 'tc')
      .map((cell) => descendants(cell, 't').map(textContent).join('').trim())
      .filter(Boolean)
    if (cells.length > 0) {
      paragraphs.push(cells.join(' · '))
    }
  }
  return { title, paragraphs }
}

export function readOdp(buffer: Buffer): AttachmentSlide[] {
  const zip = ZipArchive.open(buffer)
  const contentXml = zip.readText('content.xml')
  if (!contentXml) {
    throw new ZipFormatError('Content part is missing.')
  }
  const presentation = descendants(parseXml(contentXml), 'presentation')[0]
  if (!presentation) {
    return []
  }
  return childElements(presentation, 'page')
    .slice(0, MAX_SLIDES)
    .map((page) => {
      let title = ''
      const paragraphs: string[] = []
      for (const frame of childElements(page, 'frame')) {
        const lines = descendants(frame, 'p')
          .map((paragraph) => readOdfInlineText(paragraph).trim())
          .filter(Boolean)
        if (!title && attribute(frame, 'class') === 'title') {
          title = lines.join(' ')
        } else if (attribute(frame, 'class') !== 'page-number') {
          paragraphs.push(...lines)
        }
      }
      return { title, paragraphs }
    })
}

export function readSlidesText(slides: AttachmentSlide[]): string {
  return slides.map((slide) => [slide.title, ...slide.paragraphs].filter(Boolean).join('\n')).join('\n\n')
}
