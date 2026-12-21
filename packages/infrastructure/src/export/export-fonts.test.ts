import path from 'node:path'

import { FONT_CATALOG } from '@pecie/schemas'
import { describe, expect, it } from 'vitest'

import { buildExportFontFaces, familiesNamedIn, fontClassRules, fontsForExport, resolveFontAssetsDir } from './export-fonts'

const bundledFonts = path.resolve(__dirname, '../../../../apps/desktop/src/renderer/src/asset/fonts')

describe('PDF export typefaces', () => {
  it('picks only the catalog families a stylesheet names', () => {
    const css = `body { font-family: "Source Serif 4", Georgia, serif; }\npre { font-family: 'IBM Plex Mono', monospace }\nh1 { font-family: Unknown Face }`
    expect(familiesNamedIn(css).map((font) => font.id).sort()).toEqual(['ibm-plex-mono', 'source-serif-4'])
    expect(familiesNamedIn('p { color: red }')).toEqual([])
    const shorthand = `h1{font:italic 700 20pt/1.2 Montserrat}\nh2 { font: large "Source Sans 3", serif }\np { font: 1.5em / 120% Lora }`
    expect(familiesNamedIn(shorthand).map((font) => font.id).sort()).toEqual(['lora', 'montserrat', 'source-sans-3'])
  })

  it('declares every bundled face as a file URL with fixed weights WeasyPrint understands', async () => {
    const fontsDir = await resolveFontAssetsDir(['/nowhere', bundledFonts])
    expect(fontsDir).toBe(bundledFonts)
    const css = await buildExportFontFaces(bundledFonts, familiesNamedIn(`p { font-family: 'Source Serif 4', 'Ubuntu', 'OpenDyslexic' }`))
    expect(css).toMatch(/font-family: 'Source Serif 4';\n {2}font-style: italic;\n {2}font-weight: 700;\n {2}src: url\('file:\/\/[^']+source-serif-4-italic-200_900-latin\.woff2'\)/)
    expect(css).toContain("font-family: 'Ubuntu';")
    expect(css).toMatch(/OpenDyslexic-Bold\.woff'\) format\('woff'\)/)
    expect(css).not.toMatch(/font-weight: \d+ \d+/)
    expect(css).toContain('unicode-range: U+0100-02BA')
  })

  it('has a face for every family in the catalog and nothing when no folder exists', async () => {
    for (const font of FONT_CATALOG) {
      expect(await buildExportFontFaces(bundledFonts, [font]), font.family).toContain(`font-family: '${font.family}';`)
    }
    expect(await resolveFontAssetsDir(['/nowhere'])).toBeNull()
    expect(await buildExportFontFaces('/nowhere', FONT_CATALOG)).toBe('')
  })

  it('adds the fonts given to parts of the text, once, with a rule for their class', () => {
    const fonts = fontsForExport(`body { font-family: 'Source Serif 4' }`, ['lora', 'source-serif-4', 'comic-sans'])
    expect(fonts.map((font) => font.id).sort()).toEqual(['lora', 'source-serif-4'])
    expect(fontClassRules(['lora', 'comic-sans'])).toBe(".font-lora { font-family: 'Lora', Georgia, 'Times New Roman', serif; }\n")
  })
})
