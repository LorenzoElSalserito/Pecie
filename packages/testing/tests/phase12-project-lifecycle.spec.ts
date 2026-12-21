import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { controlKey, createProject, launchPecie } from './support/pecie-app'

test.describe('Project lifecycle', () => {
  test('offers recovery for a damaged project and rebuilds its texts as a new project, leaving the original as it was', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Broken Harbour')
      await page.getByRole('button', { name: 'Show structure' }).click()
      await page.getByRole('treeitem', { name: 'Opening document', exact: true }).click()
      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press(`${controlKey}+a`)
      await page.keyboard.type('# Harbour lights\n\nShips at dawn.')
      await page.keyboard.press(`${controlKey}+s`)
      await expect(page.locator('.editor-footer, .editor-surface').getByText(/^Saved at/).first()).toBeVisible()
      await page.getByRole('button', { name: 'Back to projects' }).click()

      // The project loses the file that identifies it and gets a broken structure.
      await rm(path.join(projectPath, 'manifest.json'))
      await writeFile(path.join(projectPath, 'binder.json'), '{ "rootId": ', 'utf8')

      await page.locator('.recent-list__item').filter({ hasText: path.basename(projectPath) }).locator('.recent-list__open').click()
      const recovery = page.getByRole('alertdialog', { name: "This project can't be opened" })
      await expect(recovery).toContainText('The file that identifies the project (manifest.json) is missing.')
      await expect(recovery).toContainText("The project structure (binder.json) can't be read.")
      await expect(recovery).toContainText(/There are \d+ texts in docs\/ and research\//)
      await recovery.getByRole('button', { name: 'Recover the texts' }).click()

      // The recovered project opens, with the report first and the writing back.
      await expect(page.getByText(/\d+ texts? recovered into a new project\./)).toBeVisible()
      const recoveredPath = `${projectPath.slice(0, -'.pe'.length)}-recovered.pe`
      expect(existsSync(path.join(recoveredPath, 'manifest.json'))).toBe(true)
      if (await page.getByRole('button', { name: 'Show structure' }).isVisible()) {
        await page.getByRole('button', { name: 'Show structure' }).click()
      }
      const folder = page.getByRole('treeitem', { name: 'Recovered texts', exact: true })
      await expect(folder).toBeVisible()
      await page.getByRole('treeitem', { name: 'Recovery report', exact: true }).click()
      await expect(page.locator('.monaco-editor').first()).toContainText('What was wrong')
      // Only the recovered pages are there, under their own titles.
      await expect(page.getByRole('treeitem', { name: 'Opening document', exact: true })).toHaveCount(1)
      await page.getByRole('treeitem', { name: 'Opening document', exact: true }).click()
      await expect(page.locator('.monaco-editor').first()).toContainText('Ships at dawn.')

      // The damaged folder was left exactly as it was.
      expect(existsSync(path.join(projectPath, 'manifest.json'))).toBe(false)
      expect(await readFile(path.join(projectPath, 'binder.json'), 'utf8')).toBe('{ "rootId": ')
    } finally {
      await session.close()
    }
  })

  test('brings images shown from outside the project into it and rewrites the links', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      const projectPath = await createProject(session, 'Picture Story')
      const outside = path.join(session.home, 'Pictures', 'harbour at dawn.png')
      await mkdir(path.dirname(outside), { recursive: true })
      await writeFile(
        outside,
        Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')
      )
      const pagePath = path.join(projectPath, 'docs/chapters/documento-iniziale.md')
      await writeFile(pagePath, `${(await readFile(pagePath, 'utf8')).trimEnd()}\n\n![Dawn](${outside})\n`, 'utf8')

      // Reopen so the project is checked again.
      await page.getByRole('button', { name: 'Back to projects' }).click()
      await page.locator('.recent-list__item').filter({ hasText: path.basename(projectPath) }).locator('.recent-list__open').click()
      const notice = page.getByRole('status').filter({ hasText: 'Images taken from folders outside this project: 1.' })
      await expect(notice).toBeVisible()
      await notice.getByRole('button', { name: 'Bring the images into the project' }).click()
      await expect(page.getByText('Images brought into the project: 1.')).toBeVisible()
      await expect(notice).toHaveCount(0)

      const rewritten = await readFile(pagePath, 'utf8')
      expect(rewritten).toMatch(/!\[Dawn\]\(\.\.\/\.\.\/assets\/media\/harbour-at-dawn-[0-9a-f]{8}\.png\)/)
      expect(existsSync(path.join(projectPath, 'assets', 'media'))).toBe(true)
    } finally {
      await session.close()
    }
  })

  test('explains in plain words when a project folder no longer exists', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      await page.getByRole('button', { name: 'Open an existing project' }).click()
      const dialog = page.getByRole('dialog', { name: 'Open project' })
      await dialog.getByLabel('Project path').fill(path.join(session.workspace, 'nowhere.pe'))
      await dialog.getByRole('button', { name: 'Open now' }).click()
      await expect(dialog.getByRole('alert')).toHaveText('This project folder no longer exists: it may have been moved or deleted.')
    } finally {
      await session.close()
    }
  })
})
