import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { buildExportFontFaces, familiesNamedIn } from './export-fonts'
import { fontWidthRules } from './font-widths'

const BASE = fontWidthRules([])
const mirrored = (css: string): string => fontWidthRules([css]).slice(BASE.length).replace(/\s+/g, ' ').trim()

describe('font widths', () => {
  it('repeat each weight as a variation, for the same selectors and in the same order', () => {
    expect(mirrored('h1, h2 > a { color: red; font-weight: 600 } p { margin: 0 } .x{font-weight:bold!important;}')).toBe(
      "h1, h2 > a { font-variation-settings: 'wght' 600; } .x { font-variation-settings: 'wght' 700 !important; }"
    )
    expect(mirrored('a { font-weight: normal } b { font-weight: inherit } i { font-weight: var(--w) }')).toBe(
      "a { font-variation-settings: 'wght' 400; } b { font-variation-settings: inherit; }"
    )
  })

  it('follow the `font` shorthand, which also resets the weight', () => {
    for (const [value, weight] of [
      ['700 12pt/1.2 "Inter"', 700],
      ['italic bold 1.2em Lora', 700],
      ['12pt "Bold 900"', 400],
      ['italic 300 small-caps 10pt serif', 300],
      ['large serif', 400]
    ] as const)
      expect(mirrored(`p { font: ${value} }`), value).toBe(`p { font-variation-settings: 'wght' ${weight}; }`)
  })

  it('reach into nested rules and page margins, and leave font declarations alone', () => {
    expect(
      mirrored(`/* p { font-weight: 1 } */ @import url("a;b{.css"); @font-face { font-family: X; font-weight: 700 }
        @media print { em { font-weight: 500 } } @page { margin: 1cm; @top-left { content: "}"; font-weight: 600 } }`)
    ).toBe(
      "@media print { em { font-variation-settings: 'wght' 500; } } @page { @top-left { font-variation-settings: 'wght' 600; } }"
    )
  })

  it('keep the variations a rule sets itself, and survive a broken stylesheet', () => {
    expect(mirrored(`h1 { font-variation-settings: 'wght' 650, 'opsz' 20; font-weight: 700 }`)).toBe(
      "h1 { font-variation-settings: 'wght' 650, 'opsz' 20; }"
    )
    for (const css of ['h1 { font-weight: 700', '} } h1 {', 'a { content: "', '/* open']) expect(() => fontWidthRules([css])).not.toThrow()
  })
})

const resources = path.resolve(__dirname, '../../../../apps/desktop')
const WEASYPRINT = path.join(
  resources,
  `resources/export-runtime/${process.platform}-${process.arch}/weasyprint/bin/weasyprint${process.platform === 'win32' ? '.exe' : ''}`
)

describe.skipIf(!existsSync(WEASYPRINT))('font widths in a PDF', () => {
  let folder: string
  beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), 'pecie-widths-'))
  })
  afterEach(() => rm(folder, { recursive: true, force: true }))

  it('give bold text its own room', async () => {
    // The line is 552 pt wide in bold and 511 with the widths of the default weight; the page has room for 530.
    const theme = `@page { size: 187mm 12mm; margin: 0 } body, p { margin: 0; orphans: 1; widows: 1 } p { font: 700 20pt/1.2 Montserrat }`
    const faces = await buildExportFontFaces(path.join(resources, 'src/renderer/src/asset/fonts'), familiesNamedIn(theme))
    const pages = async (css: string): Promise<number> => {
      const html = path.join(folder, 'page.html')
      const pdf = path.join(folder, 'page.pdf')
      await writeFile(html, `<!doctype html><meta charset="utf-8"><style>${css}</style><p>La tesi della mia nonna: Hamburgefonstiv 0123 Wave</p>`)
      await promisify(execFile)(WEASYPRINT, ['--uncompressed-pdf', html, pdf])
      return (await readFile(pdf, 'latin1')).match(/\/Type \/Page\b/g)?.length ?? 0
    }
    expect(await pages(faces + theme)).toBe(1)
    expect(await pages(faces + theme + fontWidthRules([theme]))).toBe(2)
    // WeasyPrint starts twice, which takes seconds on a busy computer.
  }, 60_000)
})
