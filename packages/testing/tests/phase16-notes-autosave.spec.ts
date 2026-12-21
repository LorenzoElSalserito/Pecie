import { execFileSync } from 'node:child_process'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { createProject, launchPecie, stubOpenDialog } from './support/pecie-app'

function commitCount(projectPath: string): number {
  return Number(execFileSync('git', ['-C', projectPath, 'rev-list', '--count', 'HEAD']).toString().trim())
}

async function noteFile(projectPath: string, suffix: string): Promise<string> {
  const name = (await readdir(path.join(projectPath, 'research', 'notes'))).find((entry) => entry.endsWith(suffix))
  if (!name) throw new Error(`Note ${suffix} not found`)
  return path.join(projectPath, 'research', 'notes', name)
}

async function appendToNote(file: string, text: string): Promise<void> {
  await writeFile(file, `${(await readFile(file, 'utf8')).trimEnd()}\n\n${text}\n`, 'utf8')
}

async function showPanels(page: Page): Promise<void> {
  for (const name of ['Show structure', 'Show context']) {
    const toggle = page.getByRole('button', { name })
    if (await toggle.isVisible()) await toggle.click()
  }
}

function treeItem(page: Page, title: string) {
  return page.getByRole('treeitem', { name: title, exact: true })
}

test.describe('Notes, autosave and project details', () => {
  test('hands a note over to a page, from the binder and into the open editor', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Notes Story')
      await appendToNote(await noteFile(projectPath, '-note-di-lavoro.md'), 'Working note about the harbour.')
      await appendToNote(await noteFile(projectPath, '-appunti-rapidi.md'), 'Quick note about the tide.')
      const pagePath = path.join(projectPath, 'docs/chapters/documento-iniziale.md')

      await showPanels(page)
      const workNote = treeItem(page, 'Working notes')
      if (!(await workNote.isVisible())) await treeItem(page, 'Writing hub').click()
      await expect(workNote).toBeVisible()

      // Dropped into the open editor: inserted where it lands.
      const target = treeItem(page, 'Opening document')
      await target.click()
      await expect(page.locator('.monaco-editor').first()).toContainText('Start here')
      // A pointer drag in small steps, the way a hand moves: the drag starts in the binder and ends on the text.
      const source = (await treeItem(page, 'Scratchpad').boundingBox())!
      const editorBox = (await page.locator('.editor-monaco').boundingBox())!
      await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2)
      await page.mouse.down()
      await page.mouse.move(source.x + source.width / 2 + 12, source.y + source.height / 2, { steps: 4 })
      await page.mouse.move(editorBox.x + 40, editorBox.y + 12, { steps: 12 })
      await page.mouse.up()
      await expect(page.getByText('Note merged into the selected document.').first()).toBeVisible()
      await expect(treeItem(page, 'Scratchpad')).toHaveCount(0)
      await expect(page.locator('.monaco-editor').first()).toContainText('Quick note about the tide.')
      await expect.poll(async () => readFile(pagePath, 'utf8')).toContain('Quick note about the tide.')

      // Dropped on the lower half of a page in the binder: appended to it.
      const box = (await target.boundingBox())!
      await workNote.dragTo(target, { targetPosition: { x: box.width / 2, y: box.height - 3 } })
      await expect(workNote).toHaveCount(0)
      await expect.poll(async () => readFile(pagePath, 'utf8')).toMatch(/Working note about the harbour\.\s*$/)
    } finally {
      await session.close()
    }
  })

  test('autosaves without adding a checkpoint and credits the author in the overview', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Autosave Story')
      await showPanels(page)
      await treeItem(page, 'Opening document').click()
      const before = commitCount(projectPath)

      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press('End')
      await page.keyboard.type(' Typed without saving.')
      await expect(page.getByText('Unsaved changes.').first()).toBeVisible()
      await expect(page.locator('.editor-footer, .editor-surface').getByText(/^Saved at/).first()).toBeVisible({ timeout: 10_000 })
      // Typing is slow enough for an autosave to land mid-sentence: wait for the one after the last key.
      await expect.poll(async () => readFile(path.join(projectPath, 'docs/chapters/documento-iniziale.md'), 'utf8'), { timeout: 10_000 }).toContain('Typed without saving.')
      expect(commitCount(projectPath)).toBe(before)

      await expect(page.locator('.contribution-legend')).toContainText('E2E Writer')
    } finally {
      await session.close()
    }
  })

  test('keeps what is typed while a save is still running', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Slow Save Story')
      await showPanels(page)
      await treeItem(page, 'Opening document').click()
      await expect(page.locator('.monaco-editor').first()).toContainText('Start here')
      // Make every save take a while, as it does on a slow disk, so typing lands in the middle of one.
      await session.app.evaluate(({ ipcMain }) => {
        const handlers = (ipcMain as unknown as { _invokeHandlers: Map<string, (...args: unknown[]) => unknown> })._invokeHandlers
        const save = handlers.get('document:save')
        if (!save) throw new Error('document:save is not registered')
        handlers.set('document:save', async (...args: unknown[]) => {
          await new Promise((resolve) => setTimeout(resolve, 1500))
          return save(...args)
        })
      })

      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press('Control+End')
      await page.keyboard.type(' First part.')
      await page.keyboard.press('Control+s')
      await expect(page.getByText('Saving…').first()).toBeVisible()
      await page.keyboard.type(' Second part.')

      const file = path.join(projectPath, 'docs/chapters/documento-iniziale.md')
      await expect.poll(async () => readFile(file, 'utf8'), { timeout: 15_000 }).toContain('First part. Second part.')
      await expect(page.locator('.monaco-editor').first()).toContainText('First part. Second part.')
    } finally {
      await session.close()
    }
  })

  test('finds imported files by name and by their text, and opens them beside the editor', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      await createProject(session, 'Search Story')
      await showPanels(page)
      const source = path.join(session.home, 'tide-tables.txt')
      await writeFile(source, 'Harbour log.\nThe spring tide ledger lists every crossing.\n', 'utf8')
      await stubOpenDialog(session, [source])
      await page.getByRole('button', { name: 'Import document' }).first().click()
      await expect(page.locator('.binder-attachments__item', { hasText: 'tide-tables.txt' })).toBeVisible()

      await page.getByRole('button', { name: 'Global search' }).click()
      const search = page.getByRole('dialog', { name: 'Global search' })
      const input = search.getByRole('searchbox').or(search.locator('input')).first()
      const files = search.locator('section').filter({ has: page.getByRole('heading', { name: 'Files and attachments' }) })
      for (const query of ['tide-tables', 'ledger']) {
        await input.fill(query)
        await expect(files.locator('.global-search-item', { hasText: 'tide-tables.txt' })).toBeVisible()
      }
      await files.locator('.global-search-item', { hasText: 'tide-tables.txt' }).click()
      await expect(page.getByTestId('reference-pane')).toContainText('spring tide ledger')
    } finally {
      await session.close()
    }
  })

  test('changes the default citation profile of the project', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Citation Story', /^Thesis/)
      await showPanels(page)
      // A second style, added the way the guide describes: one JSON file per profile.
      const profilesDir = path.join(projectPath, 'citations', 'profiles')
      const [firstProfile] = (await readdir(profilesDir)).filter((name) => name.endsWith('.json'))
      const profile = JSON.parse(await readFile(path.join(profilesDir, firstProfile), 'utf8')) as { id: string; label?: string }
      await writeFile(path.join(profilesDir, 'e2e-alternate.json'), JSON.stringify({ ...profile, id: 'e2e-alternate', label: 'E2E alternate style' }), 'utf8')

      await page.getByRole('button', { name: 'Citation profiles' }).click()
      await page.getByRole('button', { name: 'Refresh diagnostics' }).click()
      await expect(page.getByLabel('Citation profile').locator('option[value="e2e-alternate"]')).toHaveCount(1)
      const select = page.getByLabel('Citation profile')
      await expect(select).toBeEnabled()
      const values = await select.locator('option').evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value))
      const current = await select.inputValue()
      const next = values.find((value) => value !== current)
      expect(next).toBeTruthy()
      await select.selectOption(next!)
      await expect
        .poll(async () => (JSON.parse(await readFile(path.join(projectPath, 'project.json'), 'utf8')) as { defaultCitationProfileId?: string }).defaultCitationProfileId)
        .toBe(next)
      await expect(select).toHaveValue(next!)
    } finally {
      await session.close()
    }
  })
})
