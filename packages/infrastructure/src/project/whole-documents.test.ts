import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import type { ExportProfile } from '@pecie/schemas'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { ProjectFileSystem } from '../fs/project-file-system'
import { buildPandocArgs } from './export-arg-builder'

const PANDOC = path.resolve(
  __dirname,
  `../../../../apps/desktop/resources/export-runtime/${process.platform}-${process.arch}/pandoc/bin/pandoc${process.platform === 'win32' ? '.exe' : ''}`
)

let folder: string
let project: string
beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'pecie-whole-'))
  project = path.join(folder, 'book.pe')
  await mkdir(project)
})
afterEach(() => rm(folder, { recursive: true, force: true }))

describe.skipIf(!existsSync(PANDOC))('whole documents', () => {
  async function exported(format: ExportProfile['format'], template?: string): Promise<string> {
    const inputPath = path.join(project, 'in.md')
    const outputPath = path.join(project, `out.${format}`)
    await writeFile(inputPath, '---\ntitle: "Città & mare"\nauthor: [Ada, Leo]\nlang: it-IT\n---\n\n# Uno\n\nPerché no.\n')
    const profile = { id: 'one', format, ...(template ? { template } : {}) } as ExportProfile
    const args = await buildPandocArgs({ fileSystem: new ProjectFileSystem(), projectPath: project, inputPath, outputPath, profile })
    await promisify(execFile)(PANDOC, args)
    return readFile(outputPath, 'utf8')
  }

  it('carry the title, the authors and the language of the project', async () => {
    const html = await exported('html')
    expect(html).toMatch(/^<!DOCTYPE html>/)
    expect(html).toContain('lang="it-IT"')
    expect(html).toContain('<meta charset="utf-8" />')
    expect(html).toContain('<title>Città &amp; mare</title>')

    const latex = await exported('latex')
    expect(latex).toContain('\\documentclass')
    expect(latex).toContain('\\title{Città \\& mare}')
    expect(latex).toContain('\\author{Ada \\and Leo}')
    expect(latex).toContain('\\end{document}')

    const jats = await exported('jats')
    expect(jats).toMatch(/^<\?xml version="1\.0" encoding="utf-8"/)
    expect(jats).toContain('<article-title>Città &amp; mare</article-title>')
    expect(jats.match(/<contrib contrib-type="author">/g)).toHaveLength(2)

    const tei = await exported('tei')
    expect(tei).toContain('<TEI xmlns="http://www.tei-c.org/ns/1.0" xml:lang="it-IT">')
    expect(tei).toContain('<title>Città &amp; mare</title>')
    expect(tei).toContain('<author>Leo</author>')
  })

  it('use the template of the profile alone when it has one', async () => {
    await writeFile(path.join(project, 'mine.tex'), '\\documentclass{book}\n\\begin{document}\n$body$\n\\end{document}\n')
    const latex = await exported('latex', 'mine.tex')
    expect(latex.match(/\\documentclass/g)).toHaveLength(1)
    expect(latex).toContain('\\documentclass{book}')
  })
})
