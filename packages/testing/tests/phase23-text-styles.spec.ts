import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { buildPackArchive, type TemplatePackManifest } from '../../pack-contract/src/index'
import { createProject, launchPecie, stubOpenDialog } from './support/pecie-app'
import { readFromZip } from './support/zip'

async function writePack(folder: string, id: string, extra: Partial<TemplatePackManifest>): Promise<string> {
  const { archive } = await buildPackArchive(
    {
      format: 'pecie-template-pack',
      formatVersion: 1,
      id,
      version: '1.0.0',
      title: id,
      publisher: { name: 'Example' },
      license: 'MIT',
      compatibility: { pecie: '>=0.2.0 <1.0.0' },
      ...extra
    },
    new Map()
  )
  const file = path.join(folder, `${id}.pe-template`)
  await writeFile(file, archive)
  return file
}

test('offers the text styles of a pack in the editor, and carries them into the preview and the exports', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-styles-'))
  const session = await launchPecie()
  const { page } = session
  try {
    const thesis = await writePack(folder, 'org.example.a-thesis', { title: 'Thesis pages', documentKinds: ['thesis'] })
    const screenplay = await writePack(folder, 'org.example.screenplay', {
      title: 'Screenplay styles',
      documentKinds: ['screenplay', 'videoScript'],
      textStyles: [
        {
          id: 'scene',
          name: 'Scene heading',
          kind: 'paragraph',
          next: 'scene',
          look: { uppercase: true, fontWeight: 700, indentLeft: 10, fontFamily: 'IBM Plex Mono', color: '#aa3355' }
        },
        { id: 'publication', name: 'Publication', kind: 'text', look: { italic: true } }
      ]
    })

    const projectPath = await createProject(session, 'Night Boat', /^Screenplay/)
    await page.getByRole('button', { name: 'Show structure' }).click()
    await page.getByRole('treeitem', { name: 'Screenplay title page' }).first().click()
    const editor = page.locator('.monaco-editor').first()
    await editor.click()
    await page.keyboard.press('Control+A')
    await page.keyboard.press('Delete')
    await page.keyboard.type('int. harbour - night')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Anna reads the Gazette')

    const tools = page.getByRole('button', { name: 'Writing assistance tools' })
    if ((await tools.getAttribute('aria-pressed')) !== 'true') await tools.click()
    const styles = page.getByRole('combobox', { name: 'Text style' })
    await expect(page.getByRole('combobox', { name: 'Font of the selected text' })).toBeVisible()
    await expect(styles).toHaveCount(0)

    // The packs made for a screenplay come first, and adding one tells where its styles are.
    await page.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await settings.getByRole('button', { name: 'Template packs' }).first().click()
    const section = settings.locator('#settings-section-template-packs')
    for (const file of [thesis, screenplay]) {
      await stubOpenDialog(session, [file])
      await section.getByRole('button', { name: 'Install a pack…' }).click()
      await expect(section.locator('[data-pack-id]')).toHaveCount(file === thesis ? 1 : 2)
    }
    const cards = section.locator('[data-pack-id]')
    await expect(cards.first()).toContainText('Made for: Screenplay, Video Script')
    await expect(cards.first()).toContainText('Right for this project')
    await expect(cards.last()).toContainText('Made for: Thesis')
    await expect(cards.last()).not.toContainText('Right for this project')
    await expect(cards.last().getByRole('button', { name: 'Add to this project' })).toHaveCount(0)
    await cards.first().getByRole('button', { name: 'Add to this project' }).click()
    await expect(section.getByRole('status')).toHaveText(
      'Text styles added to this project: Scene heading, Publication. Choose them in the formatting bar of the editor.'
    )
    await settings.getByRole('button', { name: 'Cancel' }).click()
    await expect(settings).toHaveCount(0)

    // The word at the cursor, then the whole paragraph.
    const lines = editor.locator('.view-line')
    await editor.click()
    await page.keyboard.press('Control+End')
    await styles.selectOption({ label: 'Publication' })
    await expect(lines.filter({ hasText: 'Anna reads the' })).toHaveText('Anna reads the [Gazette]{.publication}')
    await page.keyboard.press('Control+Home')
    await styles.selectOption({ label: 'Scene heading' })
    await expect(lines.nth(0)).toHaveText('::: {.scene}')
    await expect(lines.nth(1)).toHaveText('int. harbour - night')
    await expect(lines.nth(2)).toHaveText(':::')

    // One step back undoes one choice; choosing no style takes it away too.
    await page.keyboard.press('Control+Z')
    await expect(lines.nth(0)).toHaveText('int. harbour - night')
    await styles.selectOption({ label: 'Scene heading' })
    await styles.selectOption({ label: 'No style' })
    await expect(lines.nth(0)).toHaveText('int. harbour - night')
    await styles.selectOption({ label: 'Scene heading' })
    await expect(lines.nth(0)).toHaveText('::: {.scene}')

    // The marks are not words of the text.
    await expect(page.getByText('8 words')).toBeVisible()
    await page.keyboard.press('Control+S')
    await expect(page.getByText(/^Saved at/)).toBeVisible()

    await page.getByRole('tab', { name: 'Preview' }).click()
    const heading = page.locator('.markdown-render [data-style="scene"] > p')
    await expect(heading).toHaveText('int. harbour - night')
    await expect(heading).toHaveCSS('text-transform', 'uppercase')
    await expect(heading).toHaveCSS('font-family', /IBM Plex Mono/)
    await expect(heading).toHaveCSS('color', 'rgb(170, 51, 85)')
    await expect(page.locator('.markdown-render [data-style="publication"]')).toHaveCSS('font-style', 'italic')

    await page.getByRole('button', { name: 'Export' }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Export content' })
    const exportAs = async (format: string): Promise<string> => {
      const outputPath = path.join(projectPath, `exports/out/night.${format}`)
      await dialog.locator('[data-tutorial-id="export-format"]').selectOption(format)
      await dialog.getByLabel('Output path').fill(outputPath)
      await dialog.getByLabel('Show preview before saving').uncheck()
      await dialog.getByRole('button', { name: 'Start export' }).click()
      await expect(dialog).toContainText(`Saved in ${outputPath}`, { timeout: 45_000 })
      return outputPath
    }
    const docx = await exportAs('docx')
    expect(readFromZip(docx, 'word/document.xml')).toMatch(/w:pStyle w:val="Pecie-scene"[\s\S]*int. harbour/)
    expect(readFromZip(docx, 'word/styles.xml')).toContain('w:val="Scene heading"')
    expect(readFromZip(await exportAs('odt'), 'content.xml')).toContain('text:style-name="Pecie_publication"')
    const rtf = await readFile(await exportAs('rtf'), 'utf8')
    expect(rtf).toMatch(/^\{\\rtf1/)
    expect(rtf).toContain('\\caps ')
    expect(await readFile(await exportAs('html'), 'utf8')).toContain('.scene > p')
    const text = await readFile(await exportAs('txt'), 'utf8')
    expect(text).toContain('Anna reads the Gazette')
    expect(text).not.toMatch(/:::|\{\./)
    expect((await readFile(await exportAs('pdf'))).subarray(0, 5).toString()).toBe('%PDF-')
  } finally {
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})
