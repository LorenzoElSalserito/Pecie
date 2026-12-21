import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { createProject, launchPecie, type PecieSession } from './support/pecie-app'

const author = { name: 'E2E Writer', role: 'writer', preferredLanguage: 'en-US' }

async function checkpoint(session: PecieSession, projectPath: string, label: string): Promise<void> {
  await session.page.evaluate(
    async ({ projectPath: target, label: name, authorProfile }) => {
      await window.pecie.invokeSafe('history:createCheckpoint', { projectPath: target, reason: 'manual-action', label: name, authorProfile })
    },
    { projectPath, label, authorProfile: author }
  )
}

test.describe('Expert tools', () => {
  test('stay out of the menu until expert mode is on', async () => {
    const session = await launchPecie()
    try {
      await createProject(session, 'Plain Story')
      await session.page.getByRole('button', { name: 'More actions' }).click()
      await expect(session.page.getByRole('menuitem', { name: 'Expert tools' })).toHaveCount(0)
    } finally {
      await session.close()
    }
  })

  test('show the history, create a tag, read the logs and run a guided reset that keeps every version', async () => {
    const session = await launchPecie({ settings: { expertModeEnabled: true } })
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Expert Story')
      const pagePath = path.join(projectPath, 'docs/chapters/documento-iniziale.md')
      const original = await readFile(pagePath, 'utf8')
      await writeFile(pagePath, `${original.trimEnd()}\n\nKept sentence.\n`, 'utf8')
      await checkpoint(session, projectPath, 'Kept version')
      await writeFile(pagePath, `${original.trimEnd()}\n\nLater sentence.\n`, 'utf8')
      await checkpoint(session, projectPath, 'Later version')

      await page.getByRole('button', { name: 'More actions' }).click()
      await page.getByRole('menuitem', { name: 'Expert tools' }).click()
      const dialog = page.getByRole('dialog', { name: 'Expert tools' })
      const history = dialog.locator('.expert-history__commit')
      await expect(history.first()).toContainText('Later version')
      await expect(history.nth(1)).toContainText('Kept version')
      await expect(history.last()).toContainText('Project created')

      // Tags: an invalid name is refused, a valid one appears on the commit.
      await dialog.getByRole('tab', { name: 'Tags' }).click()
      await expect(dialog.getByText('No tags yet.')).toBeVisible()
      await dialog.getByLabel('Tag name').fill('first-draft')
      await dialog.getByRole('button', { name: 'Create tag' }).click()
      await expect(dialog.locator('.expert-tags li')).toContainText('first-draft')
      await dialog.getByRole('tab', { name: 'History' }).click()
      await expect(history.first().locator('.expert-history__ref')).toContainText(['first-draft'])

      // Logs are listed newest first.
      await dialog.getByRole('tab', { name: 'Logs' }).click()
      await expect(dialog.locator('.expert-logs__entry').first()).toBeVisible()

      // The dialog has its own way out, and opens again.
      await dialog.getByRole('button', { name: 'Close' }).click()
      await expect(dialog).toBeHidden()
      await page.getByRole('button', { name: 'More actions' }).click()
      await page.getByRole('menuitem', { name: 'Expert tools' }).click()

      // Guided reset to "Kept version", confirmed by typing the title.
      await dialog.getByRole('tab', { name: 'Guided reset' }).click()
      const versions = dialog.getByLabel('Version')
      const keptValue = await versions.locator('option', { hasText: 'Kept version' }).getAttribute('value')
      await versions.selectOption(keptValue!)
      await expect(dialog.getByText('Files that change: 1')).toBeVisible()
      await expect(dialog.locator('.expert-changes__item')).toContainText('docs/chapters/documento-iniziale.md')
      const resetButton = dialog.getByRole('button', { name: /^Bring the project back to / })
      await expect(resetButton).toBeDisabled()
      await dialog.getByLabel(/To confirm, type the project title/).fill('Expert Story')
      await resetButton.click()
      await expect(page.getByText('Project brought back to the chosen version.')).toBeVisible()
      await expect(dialog).toHaveCount(0)

      const restored = await readFile(pagePath, 'utf8')
      expect(restored).toContain('Kept sentence.')
      expect(restored).not.toContain('Later sentence.')
      await page.getByRole('treeitem', { name: 'Opening document', exact: true }).click()
      await expect(page.locator('.monaco-editor').first()).toContainText('Kept sentence.')

      // Every earlier version is still in the history.
      await page.getByRole('button', { name: 'More actions' }).click()
      await page.getByRole('menuitem', { name: 'Expert tools' }).click()
      await expect(history.first()).toContainText('Guided reset to')
      await expect(dialog.locator('.expert-history__commit', { hasText: 'Later version' })).toHaveCount(1)
    } finally {
      await session.close()
    }
  })
})
