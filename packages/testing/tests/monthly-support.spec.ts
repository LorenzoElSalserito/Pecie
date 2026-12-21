import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'

const appEntry = path.resolve(__dirname, '../../../apps/desktop/out/main/index.js')
const axeSource = path.resolve(__dirname, '../../../node_modules/axe-core/axe.min.js')
const month = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
const currentMonth = month(new Date())
const previousMonth = month(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1))

async function seed(theme = 'light', locale = 'it-IT', tutorial = true) {
  const root = await mkdtemp(path.join(tmpdir(), 'pecie-support-e2e-'))
  const appData = path.join(root, '.pecie')
  const workspace = path.join(root, 'workspace')
  await mkdir(appData, { recursive: true })
  await mkdir(workspace)
  await writeFile(path.join(appData, 'app-settings.json'), JSON.stringify({
    workspaceDirectory: workspace, locale, theme, fontPreference: 'classic', uiZoom: 100,
    recentProjectPaths: [], archivedProjectPaths: [], expertModeEnabled: false,
    authorProfile: { name: 'Support Tester', role: 'writer', preferredLanguage: locale },
    preview: { mode: 'ultra-performance', disclosuresSeen: { 'ultra-performance': true }, pageMarkers: { byProjectAndProfile: {} } },
    tutorialProgress: { completedTutorialIds: tutorial ? ['launcher-basics'] : [], skippedTutorialIds: [] },
    onboardingCompleted: tutorial
  }))
  // Isolate app home through Electron's path API; keep the process HOME untouched.
  const launcher = path.join(root, 'launch.cjs')
  await writeFile(launcher, `const { app } = require('electron'); app.setPath('home', ${JSON.stringify(root)}); require(${JSON.stringify(appEntry)});`)
  return { root, appData, launcher }
}

async function launch(f: Awaited<ReturnType<typeof seed>>) {
  const app = await electron.launch({
    args: ['--no-sandbox', '--disable-gpu', '--lang=en-US', f.launcher],
    env: { ...process.env, ELECTRON_DISABLE_SANDBOX: '1' }
  })
  let page: Page | undefined
  for (let attempt = 0; attempt < 60 && !page; attempt++) {
    page = (await app.windows()).find((window) => !window.url().startsWith('data:text/html'))
    if (!page) await new Promise((resolve) => setTimeout(resolve, 500))
  }
  if (!page) throw new Error('Main renderer window did not appear.')
  await page.waitForLoadState('domcontentloaded')
  await page.locator('.launcher-shell').waitFor()
  return { app, page }
}

async function seedPrevious(f: Awaited<ReturnType<typeof seed>>) {
  await writeFile(path.join(f.appData, 'monthly-support.json'), JSON.stringify({ schemaVersion: 1, lastMonth: previousMonth }))
}
async function state(f: Awaited<ReturnType<typeof seed>>) {
  return JSON.parse(await readFile(path.join(f.appData, 'monthly-support.json'), 'utf8')) as { lastMonth: string }
}

test('first month stays quiet across restart; a previous month appears once and survives settings and restart', async () => {
  const f = await seed()
  let app: ElectronApplication | undefined
  try {
    let launched = await launch(f)
    app = launched.app
    await expect.poll(async () => (await state(f)).lastMonth).toBe(currentMonth)
    await expect(launched.page.locator('.support-appeal')).toHaveCount(0)
    await app.close(); app = undefined
    launched = await launch(f); app = launched.app
    await expect(launched.page.locator('.support-appeal')).toHaveCount(0)
    await app.close(); app = undefined
    await seedPrevious(f)
    launched = await launch(f); app = launched.app
    const dialog = launched.page.getByRole('dialog', { name: 'Una pagina in più, insieme.' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('radio')).toHaveCount(5)
    await expect(dialog.getByRole('radio', { name: '10' })).toBeChecked()
    await expect(dialog.getByRole('checkbox')).toHaveCount(0)
    await launched.page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await launched.page.evaluate(() => window.pecie.invokeSafe('settings:bootstrap', {}))
    await expect(dialog).toHaveCount(0)
    await app.close(); app = undefined
    launched = await launch(f); app = launched.app
    await expect(launched.page.locator('.support-appeal')).toHaveCount(0)
  } finally { await app?.close(); await rm(f.root, { recursive: true, force: true }) }
})

test('tier selection opens only the fixed PayPal destination and reports browser failure honestly', async () => {
  const f = await seed()
  let app: ElectronApplication | undefined
  try {
    await seedPrevious(f)
    const launched = await launch(f); app = launched.app
    const page = launched.page
    const dialog = page.getByRole('dialog', { name: 'Una pagina in più, insieme.' })
    await expect(dialog).toBeVisible()
    await app.evaluate(({ shell }) => {
      shell.openExternal = async () => { throw new Error('Browser unavailable.') }
    })
    await dialog.getByRole('button', { name: 'Dona 10' }).click()
    await expect(dialog.getByRole('alert')).toContainText('Impossibile aprire PayPal')
    await app.evaluate(({ shell }) => {
      shell.openExternal = async (url: string) => { (globalThis as unknown as { donatedUrl: string }).donatedUrl = url }
    })
    await dialog.getByRole('radio', { name: '25' }).check()
    expect(await app.evaluate(() => (globalThis as unknown as { donatedUrl?: string }).donatedUrl)).toBeUndefined()
    await dialog.getByRole('button', { name: 'Dona 25' }).click()
    expect(await app.evaluate(() => (globalThis as unknown as { donatedUrl: string }).donatedUrl)).toBe('https://www.paypal.com/paypalme/lorenzodemarco92/25EUR')
    await expect(dialog.getByText('Grazie per il tuo interesse.')).toBeFocused()
    await expect(dialog).toContainText('Pecie non riceve né verifica dati di pagamento.')
    await dialog.getByRole('button', { name: 'Chiudi', exact: true }).last().click()
    await expect(dialog).toHaveCount(0)
  } finally { await app?.close(); await rm(f.root, { recursive: true, force: true }) }
})

test('onboarding has priority and does not consume a pending reminder', async () => {
  const f = await seed('light', 'it-IT', false)
  let app: ElectronApplication | undefined
  try {
    await seedPrevious(f)
    const launched = await launch(f); app = launched.app
    await launched.page.locator('[data-tutorial-coach]').waitFor()
    await expect(launched.page.locator('.support-appeal')).toHaveCount(0)
    expect((await state(f)).lastMonth).toBe(previousMonth)
    await launched.page.locator('[data-tutorial-coach]').getByRole('button', { name: 'Chiudi', exact: true }).click()
    await expect(launched.page.locator('.support-appeal')).toBeVisible()
    await launched.page.getByRole('button', { name: 'Non ora', exact: true }).click()
    await expect(launched.page.locator('.support-appeal')).toHaveCount(0)
  } finally { await app?.close(); await rm(f.root, { recursive: true, force: true }) }
})

for (const theme of ['light', 'dark']) {
  test(`popup has no axe violations, traps focus and fits small windows: ${theme}`, async ({}, testInfo) => {
    const f = await seed(theme)
    let app: ElectronApplication | undefined
    try {
      await seedPrevious(f)
      const launched = await launch(f); app = launched.app
      const page = launched.page
      await page.setViewportSize({ width: 1400, height: 900 })
      const dialog = page.getByRole('dialog', { name: 'Una pagina in più, insieme.' })
      await expect(dialog).toBeVisible()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.waitForTimeout(300)
      await page.evaluate(await readFile(axeSource, 'utf8'))
      const violations = await page.evaluate(async () => {
        const axe = (window as unknown as { axe: { run: (context: unknown, options: unknown) => Promise<{ violations: Array<{ id: string; impact: string; nodes: unknown[] }> }> } }).axe
        return (await axe.run('.support-appeal', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations
      })
      expect(violations).toEqual([])
      for (let step = 0; step < 12; step++) {
        await page.keyboard.press('Tab')
        expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true)
      }
      await page.screenshot({ path: testInfo.outputPath(`support-${theme}.png`) })
      await page.setViewportSize({ width: 800, height: 600 })
      await dialog.getByRole('button', { name: 'Non ora', exact: true }).scrollIntoViewIfNeeded()
      await expect(dialog.getByRole('button', { name: 'Non ora', exact: true })).toBeInViewport()
      expect(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
      await page.screenshot({ path: testInfo.outputPath(`support-${theme}-small.png`) })
      await dialog.getByRole('button', { name: 'Chiudi', exact: true }).click()
      await expect(dialog).toHaveCount(0)
    } finally { await app?.close(); await rm(f.root, { recursive: true, force: true }) }
  })
}

test('all supported languages show translated appeal copy', async () => {
  for (const locale of ['en-US', 'de-DE', 'es-ES', 'fr-FR', 'nl-NL', 'pl-PL', 'pt-PT']) {
    const f = await seed('light', locale)
    let app: ElectronApplication | undefined
    try {
      await seedPrevious(f)
      const launched = await launch(f); app = launched.app
      const appeal = launched.page.locator('.support-appeal')
      await expect(appeal).toBeVisible()
      await expect(appeal).not.toContainText('appealTitle')
      await expect(appeal.locator('.support-appeal__lead')).not.toContainText('Le tue parole')
      await expect(appeal.getByRole('radio')).toHaveCount(5)
      await launched.page.keyboard.press('Escape')
      await expect(appeal).toHaveCount(0)
    } finally { await app?.close(); await rm(f.root, { recursive: true, force: true }) }
  }
})
