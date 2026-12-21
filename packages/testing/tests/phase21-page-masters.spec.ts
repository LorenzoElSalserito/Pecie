import { execFile } from 'node:child_process'
import { access, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { buildPackArchive, type BlockDefinition, type PageMasterDefinition } from '../../pack-contract/src/index'
import { createProject, launchPecie, stubOpenDialog } from './support/pecie-app'
import { readPdfPages } from './support/pdf-text'

const appEntryPath = path.resolve(__dirname, '../../../apps/desktop/out/main/index.js')

function pageMaster(
  id: string,
  role: PageMasterDefinition['role'],
  blocks: BlockDefinition[],
  zone: Partial<PageMasterDefinition['zones'][number]> = {}
): PageMasterDefinition {
  return {
    id,
    role,
    size: { width: 148, height: 210 },
    margins: { top: 30, right: 15, bottom: 20, left: 20 },
    zones: [{ id: 'zone', layout: 'stack', frame: { x: 20, y: 5, width: 110, height: 20 }, blocks, ...zone }]
  }
}

async function writePack(folder: string): Promise<string> {
  const { archive } = await buildPackArchive(
    {
      format: 'pecie-template-pack',
      formatVersion: 1,
      id: 'org.example.pages',
      version: '1.0.0',
      title: 'Thesis pages',
      publisher: { name: 'Example' },
      license: 'MIT',
      compatibility: { pecie: '>=0.2.0 <1.0.0' },
      bindings: [
        { id: 'title', source: 'project.title' },
        { id: 'subtitle', source: 'project.subtitle', fallback: 'No subtitle' }
      ],
      pageMasters: [
        pageMaster('cover', 'cover', [
          { id: 'title', kind: 'metadata', binding: 'title', style: { fontFamily: 'Figtree', fontSize: 24 } },
          { id: 'subtitle', kind: 'metadata', binding: 'subtitle' },
          { id: 'code', kind: 'qr', binding: 'title', frame: { x: 0, y: 0, width: 5, height: 5 } }
        ]),
        pageMaster('contents', 'front-matter', [{ id: 'toc', kind: 'toc', text: 'Contents list' }], {
          frame: { x: 20, y: 40, width: 100, height: 140 }
        }),
        pageMaster('odd', 'body-odd', [{ id: 'number', kind: 'page-number', text: 'odd {page}' }]),
        pageMaster('even', 'body-even', [{ id: 'number', kind: 'page-number', text: 'even {page}' }]),
        pageMaster('opener', 'chapter-opener', [{ id: 'number', kind: 'page-number', text: 'opens {page}' }]),
        pageMaster('end', 'back-matter', [{ id: 'end', kind: 'text', text: 'Printed for a test' }])
      ]
    },
    new Map([
      [
        'profiles/pages.json',
        {
          kind: 'export-profile' as const,
          bytes: new TextEncoder().encode(
            JSON.stringify({
              id: 'example-pages',
              schemaVersion: 1,
              label: 'Example pages',
              format: 'pdf',
              engine: 'weasyprint',
              include: {},
              pageLayout: 'pack.json',
              pageNumbering: 'roman-then-arabic',
              output: { filenameFrom: 'project.title', directory: 'exports/out' }
            })
          )
        }
      ]
    ])
  )
  const file = path.join(folder, 'pages.pe-template')
  await writeFile(file, archive)
  return file
}

/** pdf.js separates the pieces of a line with spaces of its own. */
const plain = (page: string | undefined): string => (page ?? '').replace(/\s+/g, ' ').trim()

test('lays out the PDF of a project with the page masters of a pack', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-pages-'))
  const session = await launchPecie()
  const { page } = session
  try {
    const packFile = await writePack(folder)
    const projectPath = await createProject(session, 'Pages & Co')
    await page.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await settings.getByRole('button', { name: 'Template packs' }).first().click()
    const section = settings.locator('#settings-section-template-packs')
    await stubOpenDialog(session, [packFile])
    await section.getByRole('button', { name: 'Install a pack…' }).click()
    await section
      .locator('[data-pack-id="org.example.pages"]')
      .getByRole('button', { name: 'Add to this project' })
      .click()
    await expect(section.getByRole('status')).toContainText('Added to this project')
    await settings.getByRole('button', { name: 'Cancel' }).click()
    await expect(settings).toHaveCount(0)

    await page.getByRole('button', { name: 'Export' }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Export content' })
    const outputPath = path.join(projectPath, 'exports/out/pages.pdf')
    await dialog.locator('[data-tutorial-id="export-format"]').selectOption('pdf')
    await dialog.locator('[data-tutorial-id="export-profile"]').selectOption('example-pages')
    await dialog.getByLabel('Output path').fill(outputPath)
    await dialog.getByLabel('Show preview before saving').uncheck()
    await dialog.getByRole('button', { name: 'Start export' }).click()
    await expect(dialog).toContainText(`Saved in ${outputPath}`, { timeout: 45_000 })

    const pages = await readPdfPages(outputPath)
    expect(plain(pages[0])).toContain('Pages & Co No subtitle')
    expect(plain(pages[1])).toContain('Contents list')
    expect(plain(pages[2])).toContain('opens 1')
    expect(plain(pages.at(-1))).toBe('Printed for a test')
  } finally {
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})

/** Runs the app with these arguments and waits for it to quit. */
function runApp(args: string[], home: string): Promise<{ code: number; stderr: string }> {
  const electron = createRequire(__filename)('electron') as unknown as string
  return new Promise((resolve) => {
    execFile(
      electron,
      ['--no-sandbox', appEntryPath, ...args],
      { env: { ...process.env, ELECTRON_DISABLE_SANDBOX: '1', HOME: home }, timeout: 45_000 },
      (error, _stdout, stderr) => resolve({ code: error ? Number(error.code ?? 1) : 0, stderr })
    )
  })
}

test('prints a sample with a pack from the command line, without a window or an installed pack', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-pages-'))
  try {
    const packFile = await writePack(folder)
    const sample = path.join(folder, 'sample.md')
    const output = path.join(folder, 'sample.pdf')
    await writeFile(
      sample,
      [
        '---',
        'project.title: Sample thesis',
        'project.subtitle: With a subtitle',
        '---',
        '',
        '# First chapter',
        '',
        'Lorem ipsum dolor sit amet. '.repeat(200),
        '',
        '# Second chapter',
        '',
        'The end.'
      ].join('\n')
    )
    const args = [`--pack-preview=${packFile}`, `--preview-source=${sample}`, `--preview-output=${output}`]
    expect((await runApp(args, folder)).code).toBe(0)

    const pages = (await readPdfPages(output)).map(plain)
    expect(pages[0]).toContain('Sample thesis With a subtitle')
    expect(pages[1]).toMatch(/Contents list First chapter .*1 Second chapter .*\d/)
    expect(pages[2]).toContain('opens 1')
    expect(pages[3]).toContain('even 2')
    expect(pages.at(-2)).toContain('Second chapter The end.')
    expect(pages.at(-2)).toMatch(/opens \d/)
    await expect(access(path.join(folder, '.pecie'))).rejects.toThrow()

    const refused = await runApp([`--pack-preview=${sample}`, ...args.slice(1)], folder)
    expect(refused.code).toBe(1)
    expect(refused.stderr).toContain('The pack was refused: not-an-archive')
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})
