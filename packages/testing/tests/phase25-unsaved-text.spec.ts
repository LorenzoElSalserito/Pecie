import { readFile, readdir, rename, writeFile } from 'node:fs/promises'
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
      // Asked again at once, it still stays: nobody reads that fast.
      await close()
      await expect(page.locator('.monaco-editor').first()).toContainText('Typed on a lost disk')
      await page.waitForTimeout(1_200)
      const closed = page.waitForEvent('close')
      await close()
      await closed
    } finally {
      await session.close().catch(() => undefined)
    }
  })

  test('is saved when the disk is back before the window is closed again', async () => {
    const { session, page, projectPath } = await start()
    try {
      const binder = path.join(projectPath, 'binder.json')
      await write(page, 'Typed on a lost disk')
      await rename(binder, `${binder}.away`)
      const close = (): Promise<void> =>
        session.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().forEach((window) => window.close()))
      await close()
      await expect(page.getByText('closing again now loses them')).toBeVisible()
      await rename(`${binder}.away`, binder)
      await page.waitForTimeout(1_200)
      await write(page, 'Typed after the disk came back')
      const closed = page.waitForEvent('close')
      await close()
      await closed
      expect(await savedPages(projectPath)).toContain('Typed after the disk came back')
    } finally {
      await session.close().catch(() => undefined)
    }
  })

  test('goes on from the end of a page just opened', async () => {
    const { session, page, projectPath } = await start()
    try {
      const editor = page.locator('.monaco-editor').first()
      await openPage(page, 'Scene 1')
      await expect(editor).toContainText('Closing')
      // No click in the text: the page has the keyboard as soon as it opens.
      await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('.monaco-editor')))).toBe(true)
      await page.keyboard.insertText('Typed at once')
      await expect.poll(() => savedPages(projectPath)).toContain('Typed at once')
      expect(await savedPages(projectPath)).toMatch(/^# Scene 1$/m)
    } finally {
      await session.close()
    }
  })

  test('is undone only in its own page', async () => {
    const { session, page, projectPath } = await start()
    try {
      const editor = page.locator('.monaco-editor').first()
      await write(page, 'Typed on the title page')
      await expect.poll(() => savedPages(projectPath)).toContain('Typed on the title page')
      await openPage(page, 'Scene 1')
      await expect(editor).not.toContainText('Typed on the title page')
      const scene = await editor.locator('.view-lines').innerText()
      await editor.click()
      await page.keyboard.press(`${controlKey}+z`)
      await page.keyboard.insertText('Typed in the scene')
      // The editor undoes a few words at a time: more steps than there are words.
      for (let step = 0; step < 8; step += 1) await page.keyboard.press(`${controlKey}+z`)
      await expect.poll(() => editor.locator('.view-lines').innerText()).toBe(scene)
      await openPage(page, 'Screenplay title page')
      await expect(editor).toContainText('Typed on the title page')
    } finally {
      await session.close()
    }
  })

  test('keeps its view on the screen once when it cannot be saved', async () => {
    const { session, page, projectPath } = await start()
    try {
      const binder = path.join(projectPath, 'binder.json')
      await write(page, 'Typed on a lost disk')
      await rename(binder, `${binder}.away`)
      const outliner = page.getByRole('tab', { name: 'Outliner' })
      await outliner.dblclick()
      await expect(page.getByText('leaving again now loses them')).toBeVisible()
      await expect(page.locator('.monaco-editor').first()).toContainText('Typed on a lost disk')
      await page.waitForTimeout(1_200)
      await outliner.click()
      await expect(page.locator('.monaco-editor')).toHaveCount(0)
    } finally {
      await session.close()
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

  test('stays in its own page when another one opens before the save answers', async () => {
    const { session, page, projectPath } = await start()
    try {
      await write(page, 'Typed on the title page')
      await expect.poll(() => savedPages(projectPath)).toContain('Typed on the title page')
      // The page is on the disk, but the answer comes late, as with a plugin at work.
      await session.app.evaluate(({ ipcMain }) => {
        const handlers = (ipcMain as unknown as { _invokeHandlers: Map<string, (...args: unknown[]) => unknown> })._invokeHandlers
        const save = handlers.get('document:save')
        if (!save) throw new Error('document:save is not registered')
        handlers.set('document:save', async (...args: unknown[]) => {
          const answer = await save(...args)
          await new Promise((resolve) => setTimeout(resolve, 1000))
          return answer
        })
      })
      await page.keyboard.press(`${controlKey}+s`)
      await openPage(page, 'Scene 1')
      await expect(page.locator('.monaco-editor').first()).not.toContainText('Typed on the title page')
      // Longer than the answer and the autosave after it.
      await page.waitForTimeout(3500)
      expect(await savedPages(projectPath)).toContain('Typed on the title page')
      await openPage(page, 'Screenplay title page')
      await expect(page.locator('.monaco-editor').first()).toContainText('Typed on the title page')
    } finally {
      await session.close()
    }
  })

  test('is kept while images from other folders are brought into the project', async () => {
    const { session, page, projectPath } = await start()
    try {
      const picture = path.join(path.dirname(projectPath), 'harbour.png')
      await writeFile(picture, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'))
      await write(page, `![Harbour](${picture})`)
      await expect.poll(() => savedPages(projectPath)).toContain('harbour.png')
      // Pecie looks for these images when the project opens.
      await page.getByRole('button', { name: 'Back to projects' }).click()
      await page.getByRole('listitem').filter({ hasText: 'Quick Hands' }).getByRole('button', { name: /Quick Hands/ }).first().click()
      await openPage(page, 'Screenplay title page')
      await expect(page.locator('.monaco-editor').first()).toContainText('harbour.png')
      // The import waits until the test lets it go, as with many large images.
      await session.app.evaluate(({ ipcMain }) => {
        const handlers = (ipcMain as unknown as { _invokeHandlers: Map<string, (...args: unknown[]) => unknown> })._invokeHandlers
        const bringIn = handlers.get('media:normalizeExternalImages')
        if (!bringIn) throw new Error('media:normalizeExternalImages is not registered')
        handlers.set('media:normalizeExternalImages', async (...args: unknown[]) => {
          await new Promise<void>((resolve) => ((globalThis as { letGo?: () => void }).letGo = resolve))
          return bringIn(...args)
        })
      })
      await page.getByRole('button', { name: 'Bring the images into the project' }).click()
      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press('Control+End')
      await page.keyboard.insertText(' Typed meanwhile')
      await session.app.evaluate(() => (globalThis as { letGo?: () => void }).letGo?.())
      await expect(page.getByText('Images brought into the project: 1.')).toBeVisible()
      await expect(page.locator('.monaco-editor').first()).toContainText('Typed meanwhile')
      await expect.poll(() => savedPages(projectPath)).toContain('Typed meanwhile')
    } finally {
      await session.close()
    }
  })

  test('is kept, with the note, when a note is dropped on its page', async () => {
    const { session, page, projectPath } = await start()
    try {
      const note = page.getByRole('treeitem', { name: 'Scratchpad' }).first()
      if (!(await note.isVisible())) await openPage(page, 'Writing hub')
      await note.click()
      await write(page, 'The tide turns at six.')
      await openPage(page, 'Screenplay title page')
      await expect(page.locator('.monaco-editor').first()).not.toContainText('The tide turns')
      await write(page, 'Typed before the note.')
      await note.dragTo(page.getByRole('treeitem', { name: 'Screenplay title page' }).first())
      await expect(page.getByText('Note merged into the selected document.').first()).toBeVisible()
      await expect(note).toHaveCount(0)
      await expect(page.locator('.monaco-editor').first()).toContainText('The tide turns at six.')
      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press('Control+End')
      await page.keyboard.insertText(' Typed after the note.')
      await expect.poll(() => savedPages(projectPath)).toContain('Typed after the note.')
      const saved = await savedPages(projectPath)
      expect(saved).toContain('Typed before the note.')
      expect(saved).toContain('The tide turns at six.')
    } finally {
      await session.close()
    }
  })

  test('is kept, with the note, when several pages are open as one text', async () => {
    const { session, page, projectPath } = await start()
    try {
      const note = page.getByRole('treeitem', { name: 'Scratchpad' }).first()
      if (!(await note.isVisible())) await openPage(page, 'Writing hub')
      await note.click()
      await write(page, 'The tide turns at six.')
      await openPage(page, 'Screenplay title page')
      await page.getByRole('tab', { name: 'Scrivenings' }).click()
      const sheet = page.getByRole('textbox', { name: 'Text of Screenplay title page' })
      await sheet.fill('Typed before the note.')
      await note.dragTo(page.getByRole('treeitem', { name: 'Screenplay title page' }).first())
      await expect(sheet).toHaveValue(/The tide turns at six\./)
      await sheet.press('Control+End')
      await sheet.pressSequentially(' Typed after the note.')
      await expect.poll(() => savedPages(projectPath)).toContain('Typed after the note.')
      const saved = await savedPages(projectPath)
      expect(saved).toContain('Typed before the note.')
      expect(saved).toContain('The tide turns at six.')
      await expect(note).toHaveCount(0)
    } finally {
      await session.close()
    }
  })

  test('leaves a note in its own project when another one opens before it is joined', async () => {
    const { session, page, projectPath } = await start()
    try {
      const note = page.getByRole('treeitem', { name: 'Scratchpad' }).first()
      if (!(await note.isVisible())) await openPage(page, 'Writing hub')
      await note.click()
      await write(page, 'The tide turns at six.')
      await openPage(page, 'Screenplay title page')
      // The note is joined on the disk, but the answer comes when the test lets it go.
      await session.app.evaluate(({ ipcMain }) => {
        const handlers = (ipcMain as unknown as { _invokeHandlers: Map<string, (...args: unknown[]) => unknown> })._invokeHandlers
        const join = handlers.get('binder:absorb-node')
        if (!join) throw new Error('binder:absorb-node is not registered')
        handlers.set('binder:absorb-node', async (...args: unknown[]) => {
          const answer = await join(...args)
          await new Promise<void>((resolve) => ((globalThis as { letGo?: () => void }).letGo = resolve))
          return answer
        })
      })
      await note.dragTo(page.getByRole('treeitem', { name: 'Screenplay title page' }).first())
      await expect.poll(() => savedPages(projectPath)).toContain('The tide turns at six.')
      await page.getByRole('button', { name: 'Back to projects' }).click()
      // Born from the same template, so its pages have the same ids.
      await createProject(session, 'Other Hands', /^Screenplay/)
      const other = (await readdir(session.workspace)).find((name) => name.endsWith('.pe') && !projectPath.endsWith(name))
      await page.getByRole('button', { name: 'Show structure' }).click()
      await openPage(page, 'Screenplay title page')
      await write(page, 'Typed in the other project.')
      await session.app.evaluate(() => (globalThis as { letGo?: () => void }).letGo?.())
      await expect.poll(() => savedPages(path.join(session.workspace, other!))).toContain('Typed in the other project.')
      await expect(page.locator('.monaco-editor').first()).not.toContainText('The tide turns')
      expect(await savedPages(path.join(session.workspace, other!))).not.toContain('The tide turns')
    } finally {
      await session.close()
    }
  })
})
