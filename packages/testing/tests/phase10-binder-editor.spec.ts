import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { controlKey, createProject, launchPecie } from './support/pecie-app'

type BinderFile = { rootId: string; nodes: Array<{ id: string; title: string; path?: string; children?: string[] }> }

async function readBinder(projectPath: string): Promise<BinderFile> {
  return JSON.parse(await readFile(path.join(projectPath, 'binder.json'), 'utf8')) as BinderFile
}

function childTitles(binder: BinderFile, parentTitle: string): string[] {
  const titleOf = new Map(binder.nodes.map((node) => [node.id, node.title]))
  const parent = parentTitle === '' ? binder.nodes.find((node) => node.id === binder.rootId) : binder.nodes.find((node) => node.title === parentTitle)
  return (parent?.children ?? []).map((id) => titleOf.get(id) ?? id)
}

function treeItem(page: Page, title: string) {
  return page.getByRole('treeitem', { name: title, exact: true })
}

async function activeElementSummary(page: Page): Promise<{ role: string | null; label: string | null; inEditor: boolean }> {
  return page.evaluate(() => ({
    role: document.activeElement?.getAttribute('role') ?? null,
    label: document.activeElement?.getAttribute('aria-label') ?? null,
    inEditor: Boolean(document.activeElement?.closest('.monaco-editor'))
  }))
}

test.describe('Binder and editor', () => {
  test('reorders, nests, drags and deletes nodes with confirmation, from mouse and keyboard', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Binder Moves')
      await page.getByRole('button', { name: 'Show structure' }).click()

      // New page after the opening document, inside the manuscript folder.
      await treeItem(page, 'Opening document').click()
      await page.getByRole('button', { name: 'New node' }).click()
      const createDialog = page.getByRole('dialog', { name: 'Add a new node to the binder' })
      await createDialog.getByLabel('What it represents').fill('Second chapter')
      await createDialog.getByLabel('Position').selectOption({ label: 'After the selected node' })
      await createDialog.getByRole('button', { name: 'Create node' }).click()
      await expect(treeItem(page, 'Second chapter')).toBeVisible()
      expect(childTitles(await readBinder(projectPath), 'Manuscript')).toEqual(['Opening document', 'Second chapter'])

      // Arrow keys browse the tree and open pages without taking the keyboard away from the tree.
      await treeItem(page, 'Project sheet').focus()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('ArrowDown')
      await expect(page.getByRole('textbox', { name: 'Title' }).or(page.locator('.editor-title-input'))).toHaveValue('Opening document')
      expect(await activeElementSummary(page)).toEqual({ role: 'treeitem', label: 'Opening document', inEditor: false })
      await page.keyboard.press('Enter')
      await expect.poll(async () => (await activeElementSummary(page)).inEditor).toBe(true)

      // Alt+arrows move the selected node: down among siblings, out of its folder, back into the folder above.
      await treeItem(page, 'Opening document').focus()
      await page.keyboard.press('Alt+ArrowDown')
      await expect.poll(async () => childTitles(await readBinder(projectPath), 'Manuscript')).toEqual(['Second chapter', 'Opening document'])
      await expect(treeItem(page, 'Opening document')).toBeFocused()
      await page.keyboard.press('Alt+ArrowLeft')
      await expect.poll(async () => childTitles(await readBinder(projectPath), '')).toEqual(['Project sheet', 'Manuscript', 'Opening document', 'Writing hub'])
      await page.getByRole('button', { name: 'Move into the folder above' }).click()
      await expect.poll(async () => childTitles(await readBinder(projectPath), 'Manuscript')).toEqual(['Second chapter', 'Opening document'])

      // Any node can be dragged: here the project sheet goes into the manuscript folder.
      await treeItem(page, 'Project sheet').dragTo(treeItem(page, 'Manuscript'))
      await expect.poll(async () => childTitles(await readBinder(projectPath), 'Manuscript')).toEqual(['Second chapter', 'Opening document', 'Project sheet'])

      // Deleting asks first; cancelling keeps the page and its file.
      const secondChapterPath = (await readBinder(projectPath)).nodes.find((node) => node.title === 'Second chapter')?.path ?? ''
      expect(existsSync(path.join(projectPath, secondChapterPath))).toBe(true)
      await treeItem(page, 'Second chapter').click()
      await page.getByRole('button', { name: 'Delete', exact: true }).click()
      const confirm = page.getByRole('alertdialog', { name: 'Delete “Second chapter”?' })
      await expect(confirm).toContainText('This cannot be undone.')
      await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(confirm).toHaveCount(0)
      await expect(treeItem(page, 'Second chapter')).toBeVisible()
      expect(existsSync(path.join(projectPath, secondChapterPath))).toBe(true)

      // The Delete key asks too; confirming removes the node and its file.
      await treeItem(page, 'Second chapter').focus()
      await page.keyboard.press('Delete')
      await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click()
      await expect(treeItem(page, 'Second chapter')).toHaveCount(0)
      expect(existsSync(path.join(projectPath, secondChapterPath))).toBe(false)

      // A folder says how many documents go with it.
      await treeItem(page, 'Manuscript').click()
      await page.getByRole('button', { name: 'Delete', exact: true }).click()
      await expect(page.getByRole('alertdialog')).toContainText('Documents inside: 2.')
      await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click()
      await expect(treeItem(page, 'Manuscript')).toBeVisible()
    } finally {
      await session.close()
    }
  })

  test('writes with the formatting tools, saves, previews, searches and keeps focus mode distraction-free', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Editor Tools')
      await page.getByRole('button', { name: 'Show structure' }).click()
      await treeItem(page, 'Opening document').click()

      const editor = page.locator('.monaco-editor').first()
      await editor.click()
      await page.keyboard.press(`${controlKey}+a`)
      await page.keyboard.press('Backspace')
      await page.keyboard.type('# Field notes')
      await page.keyboard.press('Enter')
      await page.keyboard.press('Enter')

      await page.getByRole('button', { name: 'Writing assistance tools' }).click()
      const tools = page.locator('#editor-markdown-tools')
      await tools.getByRole('button', { name: /^Bold/ }).click()
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')
      await page.keyboard.press('Enter')
      await tools.getByRole('button', { name: /^Table/ }).click()
      await page.getByLabel('Rows').fill('2')
      await page.getByLabel('Columns').fill('2')
      await page.getByRole('button', { name: 'Insert table' }).click()

      await page.keyboard.press(`${controlKey}+s`)
      await expect(page.locator('.editor-footer, .editor-surface').getByText(/^Saved at/).first()).toBeVisible()
      const saved = await readFile(path.join(projectPath, 'docs/chapters/documento-iniziale.md'), 'utf8')
      expect(saved).toContain('**bold text**')
      expect(saved).toMatch(/\|.*\|\n\|\s*-+/)

      await page.getByRole('tab', { name: 'Preview' }).click()
      const preview = page.getByRole('article', { name: 'Preview' })
      await expect(preview.locator('h1')).toHaveText('Field notes')
      await expect(preview.locator('strong')).toHaveText('bold text')
      await expect(preview.locator('table')).toBeVisible()
      await page.getByRole('tab', { name: 'Split view' }).click()
      await expect(preview).toBeVisible()
      await expect(editor).toBeVisible()
      await page.getByRole('tab', { name: 'Write' }).click()

      await page.getByRole('button', { name: 'Global search' }).click()
      const search = page.getByRole('dialog', { name: 'Global search' })
      await search.getByRole('searchbox').or(search.locator('input')).first().fill('Field notes')
      await expect(search.getByText('docs/chapters/documento-iniziale.md').first()).toBeVisible()
      await page.keyboard.press('Escape')

      // Typewriter mode keeps the caret line away from the bottom edge.
      await page.getByRole('button', { name: 'Typewriter mode' }).click()
      await expect(page.getByRole('button', { name: 'Typewriter mode' })).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('.editor-monaco--typewriter')).toHaveCount(1)

      // Focus mode hides both side panels, centres the sheet and ends with Escape.
      await page.getByRole('button', { name: 'Focus mode' }).click()
      await expect(page.getByRole('tree')).toHaveCount(0)
      await expect(page.locator('.workspace-context')).toHaveCount(0)
      const sheet = await page.locator('.editor-surface').boundingBox()
      const viewport = page.viewportSize()
      expect(sheet && viewport && Math.abs(sheet.x + sheet.width / 2 - viewport.width / 2)).toBeLessThan(24)
      await editor.click()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button', { name: 'Focus mode' })).toHaveAttribute('aria-pressed', 'false')
      await expect(page.getByRole('tree')).toBeVisible()
    } finally {
      await session.close()
    }
  })

  test('outlines the headings of the open page and jumps to one from the context panel', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Outline Story')
      await page.getByRole('button', { name: 'Show structure' }).click()
      await treeItem(page, 'Opening document').click()
      const editor = page.locator('.monaco-editor').first()
      await editor.click()
      await page.keyboard.press(`${controlKey}+a`)
      await page.keyboard.press('Backspace')
      for (const line of ['# Opening', 'First scene.', '## Method', 'Details.', '```', '# not a heading', '```', '### Closing']) {
        await page.keyboard.type(line)
        await page.keyboard.press('Enter')
      }

      if (await page.getByRole('button', { name: 'Show context' }).isVisible()) {
        await page.getByRole('button', { name: 'Show context' }).click()
      }
      const outline = page.getByRole('navigation', { name: 'Page outline' })
      await expect(outline.getByRole('button')).toHaveText(['Opening', 'Method', 'Closing'])

      // From the preview, a heading brings the writer back to that line of the text.
      await page.getByRole('tab', { name: 'Preview' }).click()
      await outline.getByRole('button', { name: 'Method' }).click()
      await expect(page.getByRole('tab', { name: 'Write' })).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.type('Revised ')
      await page.keyboard.press(`${controlKey}+s`)
      await expect(page.locator('.editor-footer, .editor-surface').getByText(/^Saved at/).first()).toBeVisible()
      const saved = await readFile(path.join(projectPath, 'docs/chapters/documento-iniziale.md'), 'utf8')
      expect(saved).toContain('Revised ## Method')
    } finally {
      await session.close()
    }
  })

  test('asks before deleting a whole project from Manage projects', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Keep Me')
      await page.getByRole('button', { name: 'Back to projects' }).click()
      await page.getByRole('button', { name: 'Manage projects' }).first().click()
      const library = page.getByRole('dialog', { name: 'Archive and clean up projects' })
      await library.getByRole('button', { name: 'Delete', exact: true }).click()
      const confirm = page.getByRole('alertdialog', { name: 'Delete the project “keep-me.pe”?' })
      await expect(confirm).toContainText(projectPath)
      await confirm.getByRole('button', { name: 'Cancel' }).click()
      expect(existsSync(projectPath)).toBe(true)
      await library.getByRole('button', { name: 'Delete', exact: true }).click()
      await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click()
      await expect(library.getByText('Project deleted.')).toBeVisible()
      expect(existsSync(projectPath)).toBe(false)
      await library.getByRole('button', { name: 'Close' }).click()
      await expect(library).toBeHidden()
    } finally {
      await session.close()
    }
  })

  test('lists recent projects with their title and last opening, flags missing ones and lets the writer remove them', async () => {
    const missingProject = '/nowhere/vanished-project.pe'
    const session = await launchPecie({ settings: { recentProjectPaths: [missingProject] } })
    const { page } = session
    try {
      await createProject(session, 'Recent Story')
      await page.getByRole('button', { name: 'Back to projects' }).click()
      const recents = page.getByRole('list').filter({ has: page.locator('.recent-list__item') })
      const present = recents.getByRole('listitem').filter({ hasText: 'Recent Story' })
      await expect(present).toContainText(/Opened /)
      await expect(present.getByRole('button', { name: /Recent Story/ }).first()).toBeEnabled()
      const missing = recents.getByRole('listitem').filter({ hasText: 'vanished-project.pe' })
      await expect(missing).toContainText('Not available: the folder was moved or deleted.')
      await expect(missing.getByRole('button', { name: /vanished-project/ }).first()).toBeDisabled()
      await missing.getByRole('button', { name: 'Remove vanished-project.pe from recent projects' }).click()
      await expect(missing).toHaveCount(0)
      const settings = JSON.parse(await readFile(path.join(session.home, '.pecie', 'app-settings.json'), 'utf8')) as { recentProjectPaths: string[] }
      expect(settings.recentProjectPaths).not.toContain(missingProject)
      await present.getByRole('button', { name: /Recent Story/ }).first().click()
      await expect(page.getByRole('button', { name: 'Export' }).first()).toBeVisible()
    } finally {
      await session.close()
    }
  })

  test('opens the export dialog of a thesis on a profile that can export with the bundled components', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      await createProject(session, 'Ready Thesis', /^Thesis/)
      await page.getByRole('button', { name: 'Export' }).first().click()
      const dialog = page.getByRole('dialog', { name: 'Export content' })
      await expect(dialog.getByLabel('Export profile')).toContainText('ready')
      await expect(dialog.getByText('This profile requires additional local components before it can export.')).toHaveCount(0)
      await expect(dialog.getByRole('button', { name: 'Start export' })).toBeEnabled()
    } finally {
      await session.close()
    }
  })
})
