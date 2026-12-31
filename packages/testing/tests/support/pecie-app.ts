import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test'

const appEntryPath = path.resolve(__dirname, '../../../../apps/desktop/out/main/index.js')

export const controlKey = process.platform === 'darwin' ? 'Meta' : 'Control'

export type PecieSession = {
  app: ElectronApplication
  page: Page
  home: string
  workspace: string
  close: () => Promise<void>
}

/** Starts Pecie on a throwaway home with a finished first-run setup, in English. */
export async function launchPecie(
  options: { settings?: Record<string, unknown>; width?: number; height?: number; entry?: string } = {}
): Promise<PecieSession> {
  const home = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-'))
  const appData = path.join(home, '.pecie')
  const workspace = path.join(home, 'workspace')
  await mkdir(appData, { recursive: true })
  await mkdir(workspace, { recursive: true })
  await writeFile(
    path.join(appData, 'app-settings.json'),
    JSON.stringify({
      workspaceDirectory: workspace,
      locale: 'en-US',
      theme: 'light',
      fontPreference: 'classic',
      uiZoom: 100,
      recentProjectPaths: [],
      archivedProjectPaths: [],
      authorProfile: { name: 'E2E Writer', role: 'writer', preferredLanguage: 'en-US' },
      onboardingCompleted: true,
      ...options.settings
    }),
    'utf8'
  )
  const app = await electron.launch({
    args: ['--no-sandbox', '--lang=en-US', options.entry ?? appEntryPath],
    env: { ...process.env, ELECTRON_DISABLE_SANDBOX: '1', HOME: home }
  })
  let page: Page | undefined
  for (let attempt = 0; attempt < 60 && !page; attempt += 1) {
    page = (await app.windows()).find((entry) => !entry.url().startsWith('data:text/html'))
    if (!page) await new Promise((resolve) => setTimeout(resolve, 500))
  }
  if (!page) throw new Error('Main renderer window did not appear.')
  await page.waitForLoadState('domcontentloaded')
  await page.setViewportSize({ width: options.width ?? 1400, height: options.height ?? 900 })
  return {
    app,
    page,
    home,
    workspace,
    close: async () => {
      await app.close()
      await rm(home, { recursive: true, force: true })
    }
  }
}

/** Creates a project from the launcher and returns the path of its `.pe` folder. */
export async function createProject(session: PecieSession, title: string, template: RegExp = /^Custom Blank/): Promise<string> {
  const { page, workspace } = session
  await page.getByLabel('Project title').fill(title)
  await page.getByRole('radio', { name: template }).click()
  await page.getByRole('button', { name: 'Start writing' }).click()
  await page.getByRole('button', { name: 'Export' }).first().waitFor()
  const folder = (await readdir(workspace)).find((name) => name.endsWith('.pe'))
  if (!folder) throw new Error('Project folder was not created.')
  return path.join(workspace, folder)
}

/** Makes the next native file picker return these paths. */
export async function stubOpenDialog(session: PecieSession, filePaths: string[]): Promise<void> {
  await session.app.evaluate(({ dialog }, files) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: files })) as typeof dialog.showOpenDialog
  }, filePaths)
}
