import { access, readdir } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { FONT_CATALOG, fontFamilyStack, type FontDefinition } from '@pecie/schemas'

/**
 * Embeds Pecie's bundled typefaces in PDF exports rendered by WeasyPrint.
 *
 * The fonts are the same woff2 files the app ships for the editor
 * (`asset/fonts/<id>/<id>-<style>-<weight>-<subset>.woff2`). Only the families a
 * stylesheet names are declared, so WeasyPrint does not load the whole catalog.
 * WeasyPrint ignores weight ranges in `@font-face`, so a variable file is declared
 * once per weight the print themes use and WeasyPrint instantiates it.
 */

const SUBSET_RANGES: Record<string, string> = {
  latin:
    'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
  'latin-ext':
    'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF'
}

const VARIABLE_WEIGHTS = [400, 500, 600, 700]

const OPEN_DYSLEXIC_FACES: Array<[string, 'normal' | 'italic', number]> = [
  ['OpenDyslexic-Regular.woff', 'normal', 400],
  ['OpenDyslexic-Italic.woff', 'italic', 400],
  ['OpenDyslexic-Bold.woff', 'normal', 700],
  ['OpenDyslexic-BoldItalic.woff', 'italic', 700]
]

const FACE_FILE = /^(?<id>[a-z0-9-]+)-(?<style>normal|italic)-(?<weight>\d+(?:_\d+)?)-(?<subset>latin(?:-ext)?)\.woff2$/

function fontFace(family: string, style: string, weight: number, fileUrl: string, format: string, range?: string): string {
  return [
    '@font-face {',
    `  font-family: '${family}';`,
    `  font-style: ${style};`,
    `  font-weight: ${weight};`,
    `  src: url('${fileUrl}') format('${format}');`,
    ...(range ? [`  unicode-range: ${range};`] : []),
    '}'
  ].join('\n')
}

/** The catalog families a stylesheet asks for by name, in a `font-family` or `font` declaration. */
export function familiesNamedIn(css: string): FontDefinition[] {
  const declarations = [...css.matchAll(/(?<![\w-])font(-family)?\s*:\s*([^;}]+)/gi)].map(([, family, value = '']) =>
    // In `font` the families come after the size, which may carry the line height.
    family ? value : value.replace(/^.*?(?:[\d.]+(?:[a-z]+|%)|(?:small|medium|large|larger|smaller))(?:\s*\/\s*[\w.%]+)?\s+(?=\D)/i, '')
  )
  const names = new Set(
    declarations.flatMap((value) => value.split(',').map((name) => name.trim().replace(/^['"]|['"]$/g, '').toLowerCase()))
  )
  return FONT_CATALOG.filter((font) => names.has(font.family.toLowerCase()))
}

/** The theme's families plus the fonts given to parts of the text, each once. */
export function fontsForExport(themeCss: string, inlineFontIds: readonly string[]): FontDefinition[] {
  const wanted = new Set([...familiesNamedIn(themeCss).map((font) => font.id), ...inlineFontIds])
  return FONT_CATALOG.filter((font) => wanted.has(font.id))
}

/** `.font-<id>` rules for the parts of the text set in their own font (Pandoc keeps the class). */
export function fontClassRules(inlineFontIds: readonly string[]): string {
  return FONT_CATALOG.filter((font) => inlineFontIds.includes(font.id))
    .map((font) => `.font-${font.id} { font-family: ${fontFamilyStack(font)}; }\n`)
    .join('')
}

/** First existing directory among the candidates, or null when none is present. */
export async function resolveFontAssetsDir(candidates: readonly string[]): Promise<string | null> {
  for (const candidate of candidates) {
    try {
      await access(path.join(candidate, 'source-serif-4'))
      return candidate
    } catch {
      // try the next location
    }
  }
  return null
}

export async function buildExportFontFaces(fontAssetsDir: string, fonts: readonly FontDefinition[]): Promise<string> {
  const blocks: string[] = []
  for (const font of fonts) {
    const directory = path.join(fontAssetsDir, font.id)
    let files: string[]
    try {
      files = (await readdir(directory)).sort()
    } catch {
      continue
    }

    if (font.id === 'open-dyslexic') {
      for (const [file, style, weight] of OPEN_DYSLEXIC_FACES) {
        if (files.includes(file)) {
          blocks.push(fontFace(font.family, style, weight, pathToFileURL(path.join(directory, file)).href, 'woff'))
        }
      }
      continue
    }

    for (const file of files) {
      const face = FACE_FILE.exec(file)?.groups
      if (!face || face.id !== font.id) {
        continue
      }
      const [low, high] = (face.weight ?? '400').split('_').map(Number) as [number, number | undefined]
      const weights = high === undefined ? [low] : VARIABLE_WEIGHTS.filter((weight) => weight >= low && weight <= high)
      const url = pathToFileURL(path.join(directory, file)).href
      for (const weight of weights) {
        blocks.push(fontFace(font.family, face.style ?? 'normal', weight, url, 'woff2', SUBSET_RANGES[face.subset ?? 'latin']))
      }
    }
  }
  return blocks.length > 0 ? `/* Pecie bundled typefaces, embedded in the PDF. */\n${blocks.join('\n')}\n` : ''
}
