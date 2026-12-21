import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'

const appEntryPath = path.resolve(__dirname, '../../../apps/desktop/out/main/index.js')
const controlKey = process.platform === 'darwin' ? 'Meta' : 'Control'
const STAMP = 'Stamped by plugin'

async function seed(homeDirectory: string): Promise<string> {
  const appDataDirectory = path.join(homeDirectory, '.pecie')
  const workspaceDirectory = path.join(homeDirectory, 'workspace')
  const pluginDirectory = path.join(appDataDirectory, 'plugins', 'stamper')
  await mkdir(pluginDirectory, { recursive: true })
  await mkdir(workspaceDirectory, { recursive: true })
  await writeFile(
    path.join(appDataDirectory, 'app-settings.json'),
    JSON.stringify({
      workspaceDirectory,
      locale: 'en-US',
      theme: 'light',
      fontPreference: 'classic',
      uiZoom: 100,
      recentProjectPaths: [],
      archivedProjectPaths: [],
      authorProfile: { name: 'Plugin Reload Tester', role: 'writer', preferredLanguage: 'en-US' },
      onboardingCompleted: true
    }),
    'utf8'
  )
  // Rewrites every document right after the editor saves it.
  await writeFile(
    path.join(pluginDirectory, 'plugin.json'),
    JSON.stringify({
      id: 'stamper',
      schemaVersion: 1,
      label: 'Stamper',
      version: '0.1.0',
      entryPoint: 'index.js',
      permissions: ['project.read', 'project.write'],
      hooks: ['onDocumentSave']
    }),
    'utf8'
  )
  await writeFile(
    path.join(pluginDirectory, 'index.js'),
    `module.exports.hooks = {
      async onDocumentSave(context) {
        await context.project.writeDocument({
          documentId: context.payload.document.documentId,
          markdown: '# ${STAMP}\\n\\nThe plugin rewrote this document after it was saved.'
        })
        return { ok: true }
      }
    }`,
    'utf8'
  )
  return workspaceDirectory
}

async function waitForMainWindow(electronApp: ElectronApplication): Promise<Page> {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const mainPage = (await electronApp.windows()).find((entry) => !entry.url().startsWith('data:text/html'))
    if (mainPage) {
      await mainPage.waitForLoadState('domcontentloaded')
      return mainPage
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }

  throw new Error('Main renderer window did not appear.')
}

async function markdownFilesContaining(directory: string, needle: string): Promise<string[]> {
  const matches: string[] = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) matches.push(...(await markdownFilesContaining(fullPath, needle)))
    else if (entry.name.endsWith('.md') && (await readFile(fullPath, 'utf8')).includes(needle)) matches.push(fullPath)
  }
  return matches
}

test.describe('Plugin writes to the open document', () => {
  test('the editor shows the plugin version and does not overwrite it', async () => {
    const homeDirectory = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-plugin-reload-'))
    const workspaceDirectory = await seed(homeDirectory)
    const electronApp = await electron.launch({
      args: ['--no-sandbox', '--lang=en-US', appEntryPath],
      env: { ...process.env, ELECTRON_DISABLE_SANDBOX: '1', HOME: homeDirectory }
    })

    try {
      const page = await waitForMainWindow(electronApp)
      await page.getByLabel('Project title').fill('Plugin Reload')
      await page.getByRole('radio', { name: /^Custom Blank/ }).click()
      await page.getByRole('button', { name: 'Start writing' }).click()
      await page.getByRole('button', { name: 'Show structure' }).click()
      await page.getByRole('treeitem').filter({ hasText: /Scheda progetto|Project sheet|Introduzione|Introduction/ }).first().click()
      await expect(page.getByLabel('Document title')).toBeVisible()

      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press(`${controlKey}+a`)
      await page.keyboard.press('Backspace')
      await page.keyboard.type('Typed by the writer.')
      await page.keyboard.press(`${controlKey}+s`)

      await expect(page.getByText('Document updated by a plugin.').first()).toBeVisible()
      await expect(page.locator('.monaco-editor .view-lines').first()).toContainText(STAMP)
      await expect(page.locator('.monaco-editor .view-lines').first()).not.toContainText('Typed by the writer.')

      // Past the autosave delay the plugin version is still the one on disk.
      await page.waitForTimeout(2500)
      const stamped = await markdownFilesContaining(workspaceDirectory, STAMP)
      expect(stamped).toHaveLength(1)
      expect(await readFile(stamped[0], 'utf8')).not.toContain('Typed by the writer.')
    } finally {
      await electronApp.close()
      await rm(homeDirectory, { recursive: true, force: true })
    }
  })
})
