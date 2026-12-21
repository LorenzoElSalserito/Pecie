import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { buildPackArchive, type PackAssetKind, type TemplatePackManifest } from '../../pack-contract/src/index'
import { createProject, launchPecie, stubOpenDialog } from './support/pecie-app'
import { readFromZip } from './support/zip'

async function writePack(folder: string, version: string): Promise<string> {
  const manifest: Omit<TemplatePackManifest, 'assets'> = {
    format: 'pecie-template-pack',
    formatVersion: 1,
    id: 'org.example.thesis',
    version,
    title: 'University thesis',
    description: 'Title page and margins for a thesis.',
    publisher: { name: 'Example University' },
    license: 'MIT',
    compatibility: { pecie: '>=0.2.0 <1.0.0' }
  }
  const { archive } = await buildPackArchive(
    manifest,
    new Map([
      [
        'styles/thesis.css',
        { kind: 'html-template' as const, bytes: new TextEncoder().encode(`/* ${version} */`) }
      ]
    ])
  )
  const file = path.join(folder, `thesis-${version}.pe-template`)
  await writeFile(file, archive)
  return file
}

test('installs, updates, restores and removes a template pack, and refuses a broken one', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-packs-'))
  const session = await launchPecie()
  const { page } = session
  try {
    const first = await writePack(folder, '1.0.0')
    const second = await writePack(folder, '1.1.0')
    const broken = path.join(folder, 'broken.pe-template')
    await writeFile(broken, 'not a pack')

    await page.getByRole('button', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await settings.getByRole('button', { name: 'Template packs' }).first().click()
    const section = settings.locator('#settings-section-template-packs')
    await expect(section.getByRole('heading', { name: 'Template packs' })).toBeVisible()
    await expect(section.getByText('No template packs installed yet.')).toBeVisible()
    const install = section.getByRole('button', { name: 'Install a pack…' })

    await stubOpenDialog(session, [first])
    await install.click()
    await expect(section.getByRole('status')).toHaveText('“University thesis” 1.0.0 is installed.')
    const card = section.locator('[data-pack-id="org.example.thesis"]')
    await expect(card.getByRole('heading', { name: 'University thesis' })).toBeVisible()
    await expect(card).toContainText('By Example University')
    await expect(card).toContainText('Version 1.0.0')

    await stubOpenDialog(session, [second])
    await install.click()
    await expect(section.getByRole('status')).toContainText('is updated to version 1.1.0')
    await expect(card).toContainText('Version 1.1.0')
    await card.getByRole('button', { name: 'Go back to version 1.0.0' }).click()
    await expect(section.getByRole('status')).toHaveText(
      '“University thesis” is back to version 1.0.0.'
    )
    await expect(card).toContainText('Version 1.0.0')

    await stubOpenDialog(session, [broken])
    await install.click()
    const alert = section.getByRole('alert')
    await expect(alert).toContainText('This pack cannot be installed:')
    await expect(alert).toContainText('The file is not a Pecie template pack.')
    await expect(card).toContainText('Version 1.0.0')

    await card.getByRole('button', { name: 'Remove' }).click()
    const confirm = page.getByRole('alertdialog', { name: 'Remove template pack' })
    await expect(confirm).toContainText('Remove “University thesis” from Pecie?')
    await confirm.getByRole('button', { name: 'Remove' }).click()
    await expect(section.getByRole('status')).toHaveText('“University thesis” is removed.')
    await expect(section.getByText('No template packs installed yet.')).toBeVisible()
  } finally {
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})

test('adds the export profiles of a pack to the open project, where Export offers them', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-packs-'))
  const session = await launchPecie()
  const { page } = session
  try {
    const encoder = new TextEncoder()
    const { archive } = await buildPackArchive(
      {
        format: 'pecie-template-pack',
        formatVersion: 1,
        id: 'org.example.web',
        version: '1.0.0',
        title: 'Web pages',
        publisher: { name: 'Example' },
        license: 'MIT',
        compatibility: { pecie: '>=0.2.0 <1.0.0' }
      },
      new Map([
        [
          'profiles/web.json',
          {
            kind: 'export-profile' as const,
            bytes: encoder.encode(
              JSON.stringify({
                id: 'example-web',
                schemaVersion: 1,
                label: 'Example web page',
                format: 'html',
                include: {},
                template: 'templates/page.html',
                output: { filenameFrom: 'project.title', directory: 'exports/out' }
              })
            )
          }
        ],
        [
          'templates/page.html',
          {
            kind: 'html-template' as const,
            bytes: encoder.encode('<html><body>$body$</body></html>')
          }
        ]
      ])
    )
    const packFile = path.join(folder, 'web.pe-template')
    await writeFile(packFile, archive)

    await createProject(session, 'Pack Book')
    await page.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await settings.getByRole('button', { name: 'Template packs' }).first().click()
    const section = settings.locator('#settings-section-template-packs')
    await stubOpenDialog(session, [packFile])
    await section.getByRole('button', { name: 'Install a pack…' }).click()
    const card = section.locator('[data-pack-id="org.example.web"]')
    await card.getByRole('button', { name: 'Add to this project' }).click()
    await expect(section.getByRole('status')).toHaveText(
      'Added to this project: Example web page. Choose them in Export.'
    )
    await settings.getByRole('button', { name: 'Cancel' }).click()
    await expect(settings).toHaveCount(0)

    await page.getByRole('button', { name: 'Export' }).first().click()
    const exportDialog = page.getByRole('dialog', { name: 'Export content' })
    await exportDialog.getByLabel('Format').selectOption('html')
    await expect(exportDialog.getByLabel('Export profile')).toContainText('Example web page')
  } finally {
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})

const PANDOC = path.resolve(__dirname, '../../../third_party/export-runtime/linux-x64/pandoc/bin/pandoc')

/** Pandoc's own reference document, with one piece of text in one of its files replaced. */
async function referenceDocument(
  folder: string,
  format: 'docx' | 'odt',
  edit: { name: string; from: string; to: string }
): Promise<Uint8Array> {
  const source = path.join(folder, `default.${format}`)
  const target = path.join(folder, `paper.${format}`)
  await writeFile(
    source,
    execFileSync(PANDOC, ['--print-default-data-file', `reference.${format}`], { maxBuffer: 16 * 1024 * 1024 })
  )
  const script = `
import sys, zipfile
source, target, name, old, new = sys.argv[1:]
with zipfile.ZipFile(source) as reader, zipfile.ZipFile(target, 'w') as writer:
    for entry in reader.infolist():
        data = reader.read(entry)
        if entry.filename == name:
            assert old.encode() in data, 'text to replace not found'
            data = data.replace(old.encode(), new.encode())
        writer.writestr(entry, data)
`
  execFileSync('python3', ['-I', '-c', script, source, target, edit.name, edit.from, edit.to])
  return readFile(target)
}

test('exports DOCX, ODT and plain text with the page and the text a pack brings', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-packs-'))
  const session = await launchPecie()
  const { page } = session
  try {
    const encoder = new TextEncoder()
    const profile = (format: string, fields: Record<string, string>): Uint8Array =>
      encoder.encode(
        JSON.stringify({
          id: `example-${format}`,
          schemaVersion: 1,
          label: `Example ${format}`,
          format,
          include: {},
          output: { filenameFrom: 'project.title', directory: 'exports/out' },
          ...fields
        })
      )
    const { archive } = await buildPackArchive(
      {
        format: 'pecie-template-pack',
        formatVersion: 1,
        id: 'org.example.office',
        version: '1.0.0',
        title: 'Office papers',
        publisher: { name: 'Example' },
        license: 'MIT',
        compatibility: { pecie: '>=0.2.0 <1.0.0' }
      },
      new Map<string, { kind: PackAssetKind; bytes: Uint8Array }>([
        ['profiles/docx.json', { kind: 'export-profile', bytes: profile('docx', { theme: 'themes/paper.docx' }) }],
        ['profiles/odt.json', { kind: 'export-profile', bytes: profile('odt', { theme: 'themes/paper.odt' }) }],
        ['profiles/txt.json', { kind: 'export-profile', bytes: profile('txt', { template: 'templates/letter.txt' }) }],
        [
          'themes/paper.docx',
          {
            kind: 'theme',
            bytes: await referenceDocument(folder, 'docx', {
              name: 'word/document.xml',
              from: '</w:sectPr>',
              to: '<w:pgSz w:w="8391" w:h="11906"/></w:sectPr>'
            })
          }
        ],
        [
          'themes/paper.odt',
          {
            kind: 'theme',
            bytes: await referenceDocument(folder, 'odt', {
              name: 'styles.xml',
              from: 'fo:page-width="8.5in"',
              to: 'fo:page-width="14.8cm"'
            })
          }
        ],
        [
          'templates/letter.txt',
          { kind: 'html-template', bytes: encoder.encode('OFFICE COPY\n$title$, $pecie-date$\n\n$body$\n') }
        ]
      ])
    )
    const packFile = path.join(folder, 'office.pe-template')
    await writeFile(packFile, archive)

    const projectPath = await createProject(session, 'Office Book')
    await page.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await settings.getByRole('button', { name: 'Template packs' }).first().click()
    const section = settings.locator('#settings-section-template-packs')
    await stubOpenDialog(session, [packFile])
    await section.getByRole('button', { name: 'Install a pack…' }).click()
    await section
      .locator('[data-pack-id="org.example.office"]')
      .getByRole('button', { name: 'Add to this project' })
      .click()
    await expect(section.getByRole('status')).toContainText('Added to this project')
    await settings.getByRole('button', { name: 'Cancel' }).click()
    await expect(settings).toHaveCount(0)

    await page.getByRole('button', { name: 'Export' }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Export content' })
    const exportAs = async (format: string): Promise<string> => {
      const outputPath = path.join(projectPath, `exports/out/office.${format}`)
      await dialog.locator('[data-tutorial-id="export-format"]').selectOption(format)
      await dialog.locator('[data-tutorial-id="export-profile"]').selectOption(`example-${format}`)
      await dialog.getByLabel('Output path').fill(outputPath)
      await dialog.getByLabel('Show preview before saving').uncheck()
      await dialog.getByRole('button', { name: 'Start export' }).click()
      // The log names the file, so an earlier export of this dialog is never taken for this one.
      await expect(dialog).toContainText(`Saved in ${outputPath}`, { timeout: 45_000 })
      return outputPath
    }

    expect(readFromZip(await exportAs('docx'), 'word/document.xml')).toMatch(/<w:pgSz[^>]*w:w="8391"/)
    expect(readFromZip(await exportAs('odt'), 'styles.xml')).toContain('fo:page-width="14.8cm"')
    expect(await readFile(await exportAs('txt'), 'utf8')).toMatch(/^OFFICE COPY\nOffice Book, .*\d{4}\n/)

    // The start button is disabled while it works and loses the focus; Escape still closes the dialog.
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await page.getByRole('button', { name: 'Export' }).first().click()
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toHaveCount(0)
  } finally {
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})
