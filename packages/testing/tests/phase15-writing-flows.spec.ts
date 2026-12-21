import { existsSync } from 'node:fs'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { controlKey, createProject, launchPecie, stubOpenDialog } from './support/pecie-app'

const PIXEL_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')

async function openFirstPage(page: Page): Promise<void> {
  const item = page.getByRole('treeitem', { name: 'Opening document', exact: true })
  if (!(await item.isVisible())) await page.getByRole('button', { name: 'Show structure' }).click()
  await item.click()
}

async function replaceBody(page: Page, text: string): Promise<void> {
  await page.locator('.monaco-editor').first().click()
  await page.keyboard.press(`${controlKey}+a`)
  await page.keyboard.press('Backspace')
  await page.keyboard.type(text)
}

async function save(page: Page): Promise<void> {
  await page.keyboard.press(`${controlKey}+s`)
  await expect(page.locator('.editor-footer, .editor-surface').getByText(/^Saved at/).first()).toBeVisible()
}

async function waitForFile(target: string): Promise<void> {
  await expect.poll(() => existsSync(target), { timeout: 60_000 }).toBe(true)
}

test.describe('Writing flows', () => {
  test('inserts an image into the project media folder at the cursor, once per picture', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Image Story')
      const picture = path.join(session.home, 'lighthouse.png')
      await writeFile(picture, PIXEL_PNG)
      await openFirstPage(page)
      await replaceBody(page, 'Before the picture.')
      await page.keyboard.press('Enter')

      await page.getByRole('button', { name: 'Writing assistance tools' }).click()
      const tools = page.locator('#editor-markdown-tools')
      for (const alt of ['Lighthouse at night', 'Same lighthouse']) {
        await tools.getByRole('button', { name: /^Image/ }).click()
        const dialog = page.getByRole('dialog', { name: 'Insert image' })
        await stubOpenDialog(session, [picture])
        await dialog.getByRole('button', { name: 'Choose file…' }).click()
        await expect(dialog).toContainText('lighthouse.png')
        await dialog.getByLabel('Alt text (accessibility)').fill(alt)
        await dialog.getByRole('button', { name: 'Insert' }).click()
        await expect(dialog).toHaveCount(0)
        await page.keyboard.press('Enter')
      }
      await save(page)

      const file = await readFile(path.join(projectPath, 'docs/chapters/documento-iniziale.md'), 'utf8')
      const body = file.slice(file.indexOf('\n---\n') + 5)
      expect(body).toContain('Before the picture.')
      const links = [...body.matchAll(/!\[([^\]]+)\]\(([^)]+)\)/g)]
      expect(links.map((match) => match[1])).toEqual(['Lighthouse at night', 'Same lighthouse'])
      expect(new Set(links.map((match) => match[2])).size).toBe(1)
      const media = await readdir(path.join(projectPath, 'assets', 'media'))
      expect(media.filter((name) => name.endsWith('.png'))).toHaveLength(1)
      expect(path.posix.normalize(path.posix.join('docs/chapters', links[0][2]))).toBe(`assets/media/${media.find((name) => name.endsWith('.png'))}`)
    } finally {
      await session.close()
    }
  })

  test('restores a whole earlier version of a page from the timeline', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Restore Story')
      await openFirstPage(page)
      await replaceBody(page, 'The first ending.')
      await save(page)
      await replaceBody(page, 'The second ending.')
      await save(page)

      await page.getByRole('tab', { name: 'Timeline' }).click()
      const restore = page.locator('.timeline-view-main').getByRole('button', { name: 'Restore this version' })
      // Oldest first within a day: the first entry is the first save.
      await expect(restore).toHaveCount(2)
      await restore.first().click()
      // The preview shows the version first; the restore happens only from the dialog.
      const preview = page.getByRole('dialog')
      await expect(preview.getByText('Current version', { exact: true })).toBeVisible()
      await expect(preview.locator('.history-diff-pane__content').last()).toContainText('The first ending.')
      await expect(preview.getByText(/The current version stays in the timeline/)).toBeVisible()
      await preview.getByRole('button', { name: 'Restore this version' }).click()
      await expect(page.getByText('Document restored from timeline.')).toBeVisible()

      const body = await readFile(path.join(projectPath, 'docs/chapters/documento-iniziale.md'), 'utf8')
      expect(body).toContain('The first ending.')
      expect(body).not.toContain('The second ending.')
      // The restore is itself a new entry: the replaced text stays reachable.
      await expect(page.locator('.timeline-view-main').getByText(/restore/i).first()).toBeVisible()
    } finally {
      await session.close()
    }
  })

  test('selects and opens pages from the Outliner and the Corkboard, by mouse and keyboard', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      await createProject(session, 'Views Story')
      await page.getByRole('tab', { name: 'Outliner' }).click()
      const table = page.locator('.outliner-table')
      await expect(table.locator('tbody tr')).not.toHaveCount(0)

      const titleSort = table.getByRole('button', { name: 'Title' })
      await titleSort.click()
      await expect(table.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'descending')

      const row = table.getByRole('button', { name: /Opening document/ })
      await row.focus()
      await page.keyboard.press('Enter')
      await expect(row).toHaveAttribute('aria-current', 'true')
      await page.keyboard.press('Enter')
      await expect(page.getByRole('tab', { name: 'Editor' })).toHaveAttribute('aria-selected', 'true')
      await expect(page.getByRole('treeitem', { name: 'Opening document', exact: true })).toHaveAttribute('aria-selected', 'true')

      await page.getByRole('tab', { name: 'Corkboard' }).click()
      const card = page.locator('.corkboard-card').filter({ hasText: 'Opening document' })
      await expect(card).toHaveAttribute('aria-current', 'true')
      const other = page.locator('.corkboard-card').filter({ hasNotText: 'Opening document' }).first()
      await other.click()
      await expect(other).toHaveAttribute('aria-current', 'true')
      await other.click()
      await expect(page.getByRole('tab', { name: 'Editor' })).toHaveAttribute('aria-selected', 'true')
    } finally {
      await session.close()
    }
  })

  test('archives a project out of the way and restores it', async () => {
    const session = await launchPecie()
    const { page, workspace } = session
    try {
      const projectPath = await createProject(session, 'Archive Story')
      await page.getByRole('button', { name: 'Back to projects' }).click()
      await page.getByRole('button', { name: 'Manage projects' }).click()
      const library = page.getByRole('dialog', { name: 'Archive and clean up projects' })
      await library.getByRole('button', { name: 'Archive', exact: true }).first().click()
      await expect(library.getByText('Project archived.')).toBeVisible()
      expect(existsSync(projectPath)).toBe(false)
      expect(existsSync(path.join(workspace, 'Archive', path.basename(projectPath)))).toBe(true)

      await library.getByRole('button', { name: 'Restore', exact: true }).first().click()
      await expect(library.getByText('Project restored.')).toBeVisible()
      expect(existsSync(projectPath)).toBe(true)
    } finally {
      await session.close()
    }
  })

  test('writes real DOCX, ODT, EPUB and TXT files with the bundled components', async () => {
    test.setTimeout(240_000)
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Export Story')
      await openFirstPage(page)
      await replaceBody(page, '# Harbour\n\nThe boats came home at dawn.')
      await save(page)

      for (const format of ['docx', 'odt', 'epub', 'txt'] as const) {
        const target = path.join(projectPath, 'exports', 'out', `export-story.${format}`)
        await page.getByRole('button', { name: 'Export' }).first().click()
        const dialog = page.getByRole('dialog', { name: 'Export content' })
        await dialog.locator('select').first().selectOption(format)
        await dialog.getByLabel('Output path').fill(target)
        const previewToggle = dialog.locator('[data-tutorial-id="export-preview-toggle"]')
        if (await previewToggle.isChecked()) await previewToggle.click()
        await dialog.getByRole('button', { name: 'Start export' }).click()
        await waitForFile(target)
        await expect(dialog.getByRole('button', { name: 'Start export' })).toBeEnabled({ timeout: 60_000 })
        await dialog.getByRole('button', { name: 'Start export' }).focus()
        await page.keyboard.press('Escape')
        await expect(dialog).toHaveCount(0)

        const bytes = await readFile(target)
        if (format === 'txt') {
          expect(bytes.toString('utf8')).toContain('The boats came home at dawn.')
        } else {
          // Office and e-book formats are zip containers.
          expect(bytes.subarray(0, 2).toString('latin1')).toBe('PK')
          expect(bytes.length).toBeGreaterThan(1000)
        }
      }
    } finally {
      await session.close()
    }
  })
})
