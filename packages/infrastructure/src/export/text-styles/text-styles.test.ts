import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import type { TextStyleDefinition } from '@pecie/pack-contract'
import type { ExportProfile } from '@pecie/schemas'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { ProjectFileSystem } from '../../fs/project-file-system'
import { buildPandocArgs } from '../../project/export-arg-builder'
import { prepareTextStyles } from './prepare-text-styles'
import { readProjectTextStyles } from './project-text-styles'
import { editZipEntry } from './zip-entry'

const run = promisify(execFile)
const PANDOC = path.resolve(
  __dirname,
  `../../../../../apps/desktop/resources/export-runtime/${process.platform}-${process.arch}/pandoc/bin/pandoc${process.platform === 'win32' ? '.exe' : ''}`
)

const STYLES: TextStyleDefinition[] = [
  {
    id: 'character',
    name: 'Character “cue” & name',
    kind: 'paragraph',
    next: 'dialogue',
    look: {
      fontFamily: 'Courier Prime',
      fontSize: 12,
      fontWeight: 700,
      uppercase: true,
      color: '#a35',
      indentLeft: 55,
      indentFirstLine: -5,
      spaceBefore: 4,
      spaceAfter: 0,
      keepWithNext: true,
      keepTogether: true,
      borderTop: { width: 0.3, color: '#123456' }
    }
  },
  { id: 'dialogue', name: 'Dialogue', kind: 'paragraph', next: 'dialogue', look: { align: 'center', indentLeft: 25 } },
  { id: 'publication', name: 'Publication', kind: 'text', look: { italic: true, letterSpacing: 0.5 } },
  { id: 'unused', name: 'Unused', kind: 'text' }
]

const TEXT = `# Scene

::: {.character}
Anna \`code\`

::: {.font-lora}
again
:::

- a list keeps its own look
:::

::: {.dialogue}
In the [Harbour *Gazette*]{.publication}, page 2.
:::

A plain paragraph with é and [a link](https://example.org).
`

let project: string
const fileSystem = new ProjectFileSystem()

async function addPack(id: string, textStyles: TextStyleDefinition[], extra: Record<string, unknown> = {}): Promise<void> {
  const folder = path.join(project, 'exports', 'packs', id)
  await mkdir(folder, { recursive: true })
  await writeFile(
    path.join(folder, 'pack.json'),
    JSON.stringify({
      format: 'pecie-template-pack',
      formatVersion: 1,
      id,
      version: '1.0.0',
      title: `Pack ${id}`,
      publisher: { name: 'Example' },
      license: 'MIT',
      compatibility: { pecie: '>=0.2.0' },
      assets: [],
      textStyles,
      ...extra
    })
  )
}

beforeEach(async () => {
  project = path.join(await mkdtemp(path.join(tmpdir(), 'pecie-styles-')), 'one.pe')
  await mkdir(project)
})
afterEach(async () => {
  await rm(path.dirname(project), { recursive: true, force: true })
})

describe('text styles of a project', () => {
  it('come from its packs, and first from the one the profile belongs to', async () => {
    await addPack('org.example.a', [{ id: 'title', name: 'Title of A', kind: 'text' }])
    await addPack('org.example.b', [
      { id: 'title', name: 'Title of B', kind: 'text' },
      { id: 'other', name: 'Other', kind: 'text' }
    ])
    await writeFile(
      path.join(project, 'exports/packs/org.example.b/pack-record.json'),
      JSON.stringify({ version: '1.0.0', profileFiles: ['b-pdf.json'] })
    )
    await addPack('org.example.broken', [{ id: 'font-x', name: 'Broken', kind: 'text' }])

    const names = async (file?: string): Promise<string[]> =>
      (await readProjectTextStyles(fileSystem, project, file)).styles.map((style) => style.name)
    expect(await names()).toEqual(['Title of A', 'Other'])
    expect(await names('b-pdf.json')).toEqual(['Title of B', 'Other'])
  })

  it('are none in a project without packs', async () => {
    expect(await readProjectTextStyles(fileSystem, project)).toEqual({ styles: [], fontFaces: '' })
  })
})

describe('editing an archive', () => {
  it('refuses what is not one', () => {
    expect(() => editZipEntry(Buffer.from('not an archive'), 'a', (text) => text)).toThrow('Not a ZIP archive.')
  })
})

describe.skipIf(!existsSync(PANDOC))('text styles in exported documents', () => {
  const zipText = async (file: string, name: string): Promise<string> => {
    let found = ''
    editZipEntry(await readFile(file), name, (text) => {
      found = text
      return text
    })
    return found
  }

  async function exportAs(format: ExportProfile['format'], markdown = TEXT, extra: Partial<ExportProfile> = {}): Promise<string> {
    const directory = await mkdtemp(path.join(project, 'out-'))
    const inputPath = path.join(directory, 'in.md')
    const outputPath = path.join(directory, `out.${format === 'latex' ? 'tex' : format}`)
    const profile = { id: 'one', label: 'One', format, ...extra } as ExportProfile
    await writeFile(inputPath, `---\ntitle: Test\n---\n${markdown}`)
    const textStyles = await prepareTextStyles({
      fileSystem,
      projectPath: project,
      profile,
      markdown,
      directory,
      writeDefaultReference: async (kind, file) => {
        await run(PANDOC, ['-o', file, '--print-default-data-file', `reference.${kind}`])
      }
    })
    await run(PANDOC, await buildPandocArgs({ fileSystem, projectPath: project, inputPath, outputPath, profile, textStyles }))
    return outputPath
  }

  beforeEach(() => addPack('org.example.screenplay', STYLES))

  it('are styles of Word, with their look', async () => {
    const file = await exportAs('docx')
    const document = await zipText(file, 'word/document.xml')
    expect(document.match(/w:pStyle w:val="Pecie-character"/g)).toHaveLength(2)
    expect(document).toContain('w:pStyle w:val="Pecie-dialogue"')
    expect(document).toContain('w:rStyle w:val="Pecie-publication"')
    const styles = await zipText(file, 'word/styles.xml')
    const style = /<w:style [^>]*w:styleId="Pecie-character"[\s\S]*?<\/w:style>/.exec(styles)?.[0]
    expect(style).toContain('w:next w:val="Pecie-dialogue"')
    expect(style).toContain('w:hanging="283"')
    expect(style).toContain('<w:caps')
    expect(style).toContain('w:val="AA3355"')
    expect(styles).not.toContain('Unused')
  })

  it('are styles of LibreOffice, with their look', async () => {
    const file = await exportAs('odt')
    expect((await zipText(file, 'content.xml')).match(/text:style-name="Pecie_character"/g)).toHaveLength(2)
    const styles = await zipText(file, 'styles.xml')
    expect(styles).toContain('style:display-name="Character “cue” &amp; name"')
    expect(styles).toContain('style:next-style-name="Pecie_dialogue"')
    expect(styles).toContain('fo:text-indent="-5mm"')
  })

  it('leave the look to a reference document that has a style with the same name', async () => {
    for (const format of ['docx', 'odt'] as const) {
      await run(PANDOC, ['-o', path.join(project, `paper.${format}`), '--print-default-data-file', `reference.${format}`])
    }
    await addPack('org.example.screenplay', [
      { id: 'quoted', name: 'block text', kind: 'paragraph', look: { fontSize: 40 } },
      { id: 'body', name: 'text body', kind: 'paragraph', look: { fontSize: 40 } }
    ])
    const docx = await exportAs('docx', '::: {.quoted}\nOne\n:::', { theme: 'paper.docx' })
    expect(await zipText(docx, 'word/document.xml')).toContain('w:pStyle w:val="BlockText"')
    expect(await zipText(docx, 'word/styles.xml')).not.toContain('Pecie-')
    const odt = await exportAs('odt', '::: {.body}\nOne\n:::', { theme: 'paper.odt' })
    expect(await zipText(odt, 'content.xml')).toContain('text:style-name="Text_20_body"')
    expect(await zipText(odt, 'styles.xml')).not.toContain('Pecie_')
  })

  it('show in web pages and e-books', async () => {
    const html = await readFile(await exportAs('html'), 'utf8')
    expect(html).toMatch(/<style>\s*\.character > p[\s\S]*<\/head>/)
    expect(html).toContain('<div class="character">')
    const chapter = await zipText(await exportAs('epub'), 'EPUB/text/ch001.xhtml')
    expect(chapter).toContain('.publication { font-style: italic; letter-spacing: 0.5pt; }')
    expect(chapter).toContain('<span class="publication">')
  })

  it('go into the text when the profile has its own web page template, which stays the only one', async () => {
    await writeFile(path.join(project, 'page.html'), '<!doctype html><html><head><title>Mine</title></head><body>$body$</body></html>')
    const html = await readFile(await exportAs('html', undefined, { template: 'page.html' }), 'utf8')
    expect(html.match(/<head>/g)).toHaveLength(1)
    expect(html).toContain('<title>Mine</title>')
    expect(html).toContain('.character > p')
  })

  it('lay out paragraphs in RTF', async () => {
    const rtf = await readFile(await exportAs('rtf'), 'utf8')
    expect(rtf).toMatch(/^\{\\rtf1/)
    expect(rtf.match(/\\li3118 \\ri0 \\fi-283 \\keepn \\keep \\b \\caps \\fs24 /g)).toHaveLength(2)
    expect(rtf).toContain('{\\pard \\qc')
    expect(rtf).toContain('{\\i \\expndtw10 ')
    expect(rtf.split('{').length).toBe(rtf.split('}').length)
  })

  it('are environments a LaTeX template can define itself', async () => {
    const tex = await readFile(await exportAs('latex'), 'utf8')
    expect(tex).toContain('\\@ifundefined{pecie-character}{\\newenvironment{pecie-character}')
    expect(tex).toContain('\\begin{pecie-character}\n\nANNA')
    expect(tex).toContain('\\csname pecie-publication\\endcsname{')
  })

  it('keep light text readable in LaTeX, where a background needs a box of its own', async () => {
    const light = { color: '#ffffff', background: '#123a7a' }
    await addPack('org.example.boxes', [
      { id: 'notice', name: 'Notice', kind: 'paragraph', look: { ...light, indentLeft: 10 } },
      { id: 'tag', name: 'Tag', kind: 'text', look: light }
    ])
    const tex = await readFile(await exportAs('latex', '::: {.notice}\nLight\n:::\n\nA [word]{.tag}.\n'), 'utf8')
    const definition = (id: string): string => tex.split('\n').find((line) => line.includes(`\\@ifundefined{pecie-${id}}`)) ?? ''
    expect(definition('notice')).toContain('\\color[rgb]{1.000,1.000,1.000}')
    expect(definition('notice')).toContain('\\colorbox[rgb]{0.071,0.227,0.478}')
    expect(definition('tag')).not.toContain('\\color[rgb]')
  })

  it('change nothing in a document that uses none', async () => {
    for (const format of ['docx', 'odt', 'html', 'epub', 'rtf', 'latex', 'pdf'] as const) {
      expect(
        await prepareTextStyles({
          fileSystem,
          projectPath: project,
          profile: { id: 'one', format } as ExportProfile,
          markdown: 'Plain [text]{.font-lora}.',
          directory: project,
          writeDefaultReference: () => Promise.reject(new Error('not needed'))
        })
      ).toEqual({})
    }
  })
})
