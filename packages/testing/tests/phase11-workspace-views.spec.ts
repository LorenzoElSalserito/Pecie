import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { controlKey, createProject, launchPecie } from './support/pecie-app'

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

test.describe('Workspace views', () => {
  test('Scrivenings edits several pages as one text and saves each to its own file', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Composite Story')
      await page.getByRole('button', { name: 'Show structure' }).click()
      await addPageAfter(page, 'Opening document', 'Second chapter')

      // The manuscript folder becomes the composite: its pages, in binder order.
      await treeItem(page, 'Manuscript').click()
      await page.getByRole('tab', { name: 'Scrivenings' }).click()
      const sheets = page.locator('.scrivenings-sheet')
      await expect(sheets.getByRole('heading')).toHaveText(['Opening document', 'Second chapter'])

      // Typing autosaves into the page's own file; leaving the text saves at once.
      const second = page.getByRole('textbox', { name: 'Text of Second chapter' })
      await second.fill('The river at dawn.')
      const first = page.getByRole('textbox', { name: 'Text of Opening document' })
      await first.click()
      const secondSheet = page.getByRole('article', { name: 'Second chapter' })
      await expect(secondSheet.getByRole('status')).toHaveText('Saved')
      expect(await documentFile(projectPath, 'Second chapter')).toContain('The river at dawn.')

      // Ctrl+S saves the page being edited, and only into its own file.
      await first.fill('Opening line, rewritten in place.')
      await expect(page.getByRole('article', { name: 'Opening document' }).getByRole('status')).toHaveText('Unsaved changes')
      await page.keyboard.press(`${controlKey}+s`)
      await expect(page.getByRole('article', { name: 'Opening document' }).getByRole('status')).toHaveText('Saved')
      expect(await documentFile(projectPath, 'Opening document')).toContain('Opening line, rewritten in place.')
      expect(await documentFile(projectPath, 'Opening document')).not.toContain('The river at dawn.')
      expect(await documentFile(projectPath, 'Second chapter')).not.toContain('Opening line')

      // Multi-selection: any pages of the project can join the composite.
      await page.getByRole('button', { name: /^Pages: 2 of \d+$/ }).click()
      const picker = page.getByRole('group', { name: 'Pages to read in sequence' })
      await picker.getByRole('checkbox', { name: 'Opening document' }).uncheck()
      await picker.getByRole('checkbox', { name: 'Project sheet' }).check()
      await expect(sheets.getByRole('heading')).toHaveText(['Project sheet', 'Second chapter'])
      await picker.getByRole('button', { name: 'Only the structure selection' }).click()
      await expect(sheets.getByRole('heading')).toHaveText(['Opening document', 'Second chapter'])

      // A page opens in the editor with what was written here.
      await secondSheet.getByRole('button', { name: 'Open in editor' }).click()
      await expect(page.getByRole('tab', { name: 'Editor' })).toHaveAttribute('aria-selected', 'true')
      await expect(page.locator('.monaco-editor').first()).toContainText('The river at dawn.')
    } finally {
      await session.close()
    }
  })

  test('links pages with [[Title]], shows backlinks, filters and saves searches, and warns before breaking links', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Knowledge Story')
      await page.getByRole('button', { name: 'Show structure' }).click()
      await addPageAfter(page, 'Opening document', 'Harbour')
      await addPageAfter(page, 'Harbour', 'Lighthouse')

      await treeItem(page, 'Harbour').click()
      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press(`${controlKey}+a`)
      await page.keyboard.type('See [[Lighthouse]] tonight.')
      await page.keyboard.press(`${controlKey}+s`)
      await expect(page.locator('.editor-footer, .editor-surface').getByText(/^Saved at/).first()).toBeVisible()
      if (await page.getByRole('button', { name: 'Show context' }).isVisible()) {
        await page.getByRole('button', { name: 'Show context' }).click()
      }

      // Page details: status and tags go into the page's own frontmatter.
      await page.getByRole('button', { name: 'Page details' }).click()
      const context = page.locator('.workspace-context')
      await context.getByLabel('Status').selectOption({ label: 'Needs review' })
      await context.getByLabel('Tags').fill('harbour, night')
      await context.getByLabel('Tags').press('Enter')
      await expect.poll(async () => documentFile(projectPath, 'Harbour')).toContain('tags: [harbour, night]')
      expect(await documentFile(projectPath, 'Harbour')).toContain('status: needs-review')

      // Backlinks: the linked page lists who points at it.
      await treeItem(page, 'Lighthouse').click()
      const linkedFrom = context.locator('.backlink-list')
      await expect(linkedFrom.getByRole('button')).toHaveText(['Harbour'])
      await linkedFrom.getByRole('button', { name: 'Harbour' }).click()
      await expect(page.getByRole('textbox', { name: 'Title' }).or(page.locator('.editor-title-input'))).toHaveValue('Harbour')

      // Filters narrow the pages; a saved search keeps them in the project.
      await page.getByRole('button', { name: 'Global search' }).click()
      const search = page.getByRole('dialog', { name: 'Global search' })
      await search.getByLabel('Tag').selectOption('harbour')
      await search.getByLabel('Status').selectOption({ label: 'Needs review' })
      await search.getByLabel('Type').selectOption({ label: 'Writing pages' })
      const matches = search.locator('.global-search-item')
      await expect(matches.locator('strong')).toHaveText(['Harbour'])
      await search.getByRole('button', { name: 'Save this search' }).click()
      await search.getByLabel('Search name').fill('Harbour to review')
      await search.getByRole('button', { name: 'Save', exact: true }).click()
      await expect(search.getByRole('button', { name: 'Harbour to review', exact: true })).toBeVisible()
      const stored = JSON.parse(await readFile(path.join(projectPath, 'saved-searches.json'), 'utf8')) as { searches: Array<{ label: string }> }
      expect(stored.searches.map((entry) => entry.label)).toEqual(['Harbour to review'])
      await search.getByRole('button', { name: 'Clear filters' }).click()
      await expect(search.getByLabel('Tag')).toHaveValue('')
      await search.getByRole('button', { name: 'Harbour to review', exact: true }).click()
      await expect(search.getByLabel('Tag')).toHaveValue('harbour')
      await expect(matches.locator('strong')).toHaveText(['Harbour'])
      await page.keyboard.press('Escape')

      // Deleting a linked page says which links will stop working.
      await treeItem(page, 'Lighthouse').click()
      await page.getByRole('button', { name: 'Delete', exact: true }).click()
      await expect(page.getByRole('alertdialog')).toContainText('Pages linking here with [[…]]: 1. Those links will stop working.')
      await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click()
    } finally {
      await session.close()
    }
  })
})
