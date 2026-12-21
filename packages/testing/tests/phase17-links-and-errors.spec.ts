import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { controlKey, createProject, launchPecie } from './support/pecie-app'
import { embeddedPdfFonts } from './support/pdf-fonts'

type BinderFile = { nodes: Array<{ title: string; path?: string }> }

async function documentFile(projectPath: string, title: string): Promise<string> {
  const binder = JSON.parse(await readFile(path.join(projectPath, 'binder.json'), 'utf8')) as BinderFile
  const relative = binder.nodes.find((node) => node.title === title)?.path ?? ''
  return readFile(path.join(projectPath, relative), 'utf8')
}

function treeItem(page: Page, title: string) {
  return page.getByRole('treeitem', { name: title, exact: true })
}

async function addPageAfter(page: Page, anchor: string, title: string): Promise<void> {
  await treeItem(page, anchor).click()
  await page.getByRole('button', { name: 'New node' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add a new node to the binder' })
  await dialog.getByLabel('What it represents').fill(title)
  await dialog.getByLabel('Position').selectOption({ label: 'After the selected node' })
  await dialog.getByRole('button', { name: 'Create node' }).click()
  await expect(treeItem(page, title)).toBeVisible()
}

test.describe('Links, fonts on parts of the text and plain-language errors', () => {
  test('a [[link]] in the preview opens the linked page, by mouse or keyboard, and a link to a missing page says so', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      await createProject(session, 'Linked Story')
      await page.getByRole('button', { name: 'Show structure' }).click()
      await addPageAfter(page, 'Opening document', 'Harbour')
      await addPageAfter(page, 'Harbour', 'Lighthouse')

      await treeItem(page, 'Harbour').click()
      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press(`${controlKey}+a`)
      await page.keyboard.type('See [[Lighthouse|the light]], then [[Nowhere]]. Code stays: `[[Lighthouse]]`')
      await page.keyboard.press(`${controlKey}+s`)
      await expect(page.locator('.editor-footer, .editor-surface').getByText(/^Saved at/).first()).toBeVisible()

      await page.getByRole('tab', { name: 'Preview' }).click()
      const preview = page.getByRole('article', { name: 'Preview' })
      const link = preview.getByRole('link', { name: 'the light' })
      await expect(link).toBeVisible()
      await expect(preview.locator('.wiki-link--missing')).toHaveText('Nowhere')
      await expect(preview.locator('.wiki-link--missing')).toHaveAttribute('title', /No page is called “Nowhere”/)
      await expect(preview.locator('code')).toHaveText('[[Lighthouse]]')

      await link.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('textbox', { name: 'Title' }).or(page.locator('.editor-title-input'))).toHaveValue('Lighthouse')
      await expect(treeItem(page, 'Lighthouse')).toHaveAttribute('aria-selected', 'true')
    } finally {
      await session.close()
    }
  })

  test('a failure reported by the app reads as a sentence in the interface language', async () => {
    const session = await launchPecie({ settings: { expertModeEnabled: true } })
    const { page } = session
    try {
      await createProject(session, 'Tagged Story')
      await page.getByRole('button', { name: 'More actions' }).click()
      await page.getByRole('menuitem', { name: 'Expert tools' }).click()
      const dialog = page.getByRole('dialog', { name: 'Expert tools' })
      await dialog.getByRole('tab', { name: 'Tags' }).click()
      await dialog.getByLabel('Tag name').fill('first-draft')
      await dialog.getByRole('button', { name: 'Create tag' }).click()
      await expect(dialog.locator('.expert-tags li')).toContainText('first-draft')
      await dialog.getByLabel('Tag name').fill('first-draft')
      await dialog.getByRole('button', { name: 'Create tag' }).click()
      // The second tag with the same name is refused with the reason, not with a technical code.
      await expect(dialog.getByText('A tag called “first-draft” already exists. Choose another name.')).toBeVisible()
      await expect(dialog.getByText(/pecie-error|tag-exists/)).toHaveCount(0)
    } finally {
      await session.close()
    }
  })

  test('gives the selected words another font, shows it in the preview and embeds it in the PDF', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Typeset Story')
      await page.getByRole('button', { name: 'Show structure' }).click()
      await treeItem(page, 'Opening document').click()
      await expect(page.locator('.monaco-editor').first()).toContainText('Start here')
      const toolsToggle = page.getByRole('button', { name: 'Writing assistance tools' })
      if ((await toolsToggle.getAttribute('aria-pressed')) !== 'true') {
        await toolsToggle.click()
      }
      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press(`${controlKey}+a`)
      await page.keyboard.type('Plain opening.')
      await page.keyboard.press('Enter')
      await page.keyboard.type('Night at the harbour.')
      await page.keyboard.press('Shift+Home')

      const fontSelect = page.getByRole('combobox', { name: 'Font of the selected text' })
      await fontSelect.selectOption({ label: 'Lora' })
      // Choosing again replaces the font of the same words instead of nesting it.
      await fontSelect.selectOption({ label: 'Montserrat' })
      await fontSelect.selectOption({ label: 'Lora' })
      await page.keyboard.press(`${controlKey}+s`)
      await expect.poll(async () => documentFile(projectPath, 'Opening document')).toContain('Plain opening.\n[Night at the harbour.]{.font-lora}')

      await page.getByRole('tab', { name: 'Preview' }).click()
      const styled = page.getByRole('article', { name: 'Preview' }).locator('.pecie-font[data-font="lora"]')
      await expect(styled).toHaveText('Night at the harbour.')
      await expect.poll(async () => styled.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('Lora')
      await expect.poll(async () => page.evaluate(() => document.fonts.check("16px 'Lora'"))).toBe(true)

      const outputPath = path.join(projectPath, 'exports/out/typeset.pdf')
      await page.getByRole('button', { name: 'Export' }).click()
      const exportDialog = page.getByRole('dialog', { name: 'Export content' })
      await exportDialog.locator('[data-tutorial-id="export-format"]').selectOption('pdf')
      await exportDialog.locator('[data-tutorial-id="export-profile"]').selectOption('blank-markdown-pdf')
      await exportDialog.getByLabel('Output path').fill(outputPath)
      await exportDialog.getByLabel('Show preview before saving').uncheck()
      await exportDialog.getByRole('button', { name: 'Start export' }).click()
      await expect(exportDialog.getByText('Export state: export completed')).toBeVisible({ timeout: 45_000 })
      const fonts = embeddedPdfFonts(await readFile(outputPath))
      expect(fonts).toContain('Lora')
      expect(fonts.some((name) => name.startsWith('Source-Serif-4'))).toBe(true)
    } finally {
      await session.close()
    }
  })
})
