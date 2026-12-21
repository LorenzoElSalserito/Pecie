import { readFile, readdir, rename } from 'node:fs/promises'
import path from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { controlKey, createProject, launchPecie, type PecieSession } from './support/pecie-app'

/** The text of every page of the project, as it is on the disk. */
async function savedPages(projectPath: string): Promise<string> {
  const files = (await readdir(path.join(projectPath, 'docs'), { recursive: true })).filter((file) => file.endsWith('.md'))
  return (await Promise.all(files.map((file) => readFile(path.join(projectPath, 'docs', file), 'utf8')))).join('\n')
}

async function openPage(page: Page, name: string): Promise<void> {
  await page.getByRole('treeitem', { name }).first().click()
}

/** Replaces the open page with a text, and does not wait for it to be saved. */
async function write(page: Page, text: string): Promise<void> {
  await page.locator('.monaco-editor').first().click()
  await page.keyboard.press(`${controlKey}+a`)
  await page.keyboard.insertText(text)
  await expect(page.locator('.monaco-editor').first()).toContainText(text)
}

async function start(): Promise<{ session: PecieSession; page: Page; projectPath: string }> {
  const session = await launchPecie()
  const projectPath = await createProject(session, 'Quick Hands', /^Screenplay/)
  await session.page.getByRole('button', { name: 'Show structure' }).click()
  await openPage(session.page, 'Screenplay title page')
  await expect(session.page.locator('.monaco-editor').first()).toBeVisible()
  return { session, page: session.page, projectPath }
}

test.describe('text typed just before doing something else', () => {
  test('is kept when another page is opened at once', async () => {
    const { session, page, projectPath } = await start()
    try {
      await write(page, 'Typed then switched')
      await openPage(page, 'Scene 1')
      await expect(page.locator('.monaco-editor').first()).not.toContainText('Typed then switched')
      await expect.poll(() => savedPages(projectPath)).toContain('Typed then switched')
      await openPage(page, 'Screenplay title page')
      await expect(page.locator('.monaco-editor').first()).toContainText('Typed then switched')
    } finally {
      await session.close()
    }
  })

  test('is kept when the view changes at once', async () => {
    const { session, page, projectPath } = await start()
    try {
      await write(page, 'Typed then left')
      await page.getByRole('tab', { name: 'Outliner' }).or(page.getByRole('button', { name: 'Outliner' })).first().click()
      await expect(page.locator('.monaco-editor')).toHaveCount(0)
      await expect.poll(() => savedPages(projectPath)).toContain('Typed then left')
    } finally {
      await session.close()
    }
  })

  test('is kept when the window is closed at once', async () => {
    const { session, page, projectPath } = await start()
    try {
      await write(page, 'Typed then closed')
      const closed = page.waitForEvent('close')
      await session.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().forEach((window) => window.close()))
      await closed
      expect(await savedPages(projectPath)).toContain('Typed then closed')
    } finally {
      await session.close().catch(() => undefined)
    }
  })

  test('keeps the window open once when it cannot be saved', async () => {
    const { session, page, projectPath } = await start()
    try {
      const binder = path.join(projectPath, 'binder.json')
      await write(page, 'Typed on a lost disk')
      await rename(binder, `${binder}.away`)
      const close = (): Promise<void> =>
        session.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().forEach((window) => window.close()))
      await close()
      await expect(page.getByText('closing again now loses them')).toBeVisible()
      await expect(page.locator('.monaco-editor').first()).toContainText('Typed on a lost disk')
      const closed = page.waitForEvent('close')
      await close()
      await closed
    } finally {
      await session.close().catch(() => undefined)
    }
  })

  test('is in the file that is exported at once', async () => {
    const { session, page, projectPath } = await start()
    try {
      const outputPath = path.join(projectPath, 'exports/out/quick.html')
      await page.getByRole('button', { name: 'Export' }).first().click()
      const dialog = page.getByRole('dialog', { name: 'Export content' })
      await dialog.locator('[data-tutorial-id="export-format"]').selectOption('html')
      await dialog.getByLabel('Output path').fill(outputPath)
      await dialog.getByLabel('Show preview before saving').uncheck()
      await dialog.getByRole('button', { name: 'Close' }).click()

      await write(page, 'Typed then exported')
      await page.getByRole('button', { name: 'Export' }).first().click()
      await dialog.locator('[data-tutorial-id="export-format"]').selectOption('html')
      await dialog.getByLabel('Output path').fill(outputPath)
      await dialog.getByRole('button', { name: 'Start export' }).click()
      await expect(dialog).toContainText(`Saved in ${outputPath}`, { timeout: 45_000 })
      expect(await readFile(outputPath, 'utf8')).toContain('Typed then exported')
    } finally {
      await session.close()
    }
  })
})
