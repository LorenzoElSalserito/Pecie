import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { createProject, launchPecie } from './support/pecie-app'

/** Each locale with the words the test needs to find its way around. */
const LOCALES: { code: string; settings: string; save: string; info: string; infoButton?: string }[] = [
  { code: 'it-IT', settings: 'Impostazioni', save: 'Salva', info: 'Informazioni app' },
  { code: 'de-DE', settings: 'Einstellungen', save: 'Speichern', info: 'App-Informationen' },
  { code: 'es-ES', settings: 'Configuración', save: 'Guardar', info: 'Información de la app' },
  { code: 'fr-FR', settings: 'Paramètres', save: 'Enregistrer', info: 'Informations app' },
  { code: 'pt-PT', settings: 'Definições', save: 'Guardar', info: 'Informação da app' },
  { code: 'nl-NL', settings: 'Instellingen', save: 'Opslaan', info: 'Over de app', infoButton: 'Info' },
  { code: 'pl-PL', settings: 'Ustawienia', save: 'Zapisz', info: 'O aplikacji', infoButton: 'Informacje' },
  { code: 'en-US', settings: 'Settings', save: 'Save', info: 'App info' }
]

test.describe('Settings, languages and guides', () => {
  test('previews theme and zoom live, reverts them on cancel and keeps them on save', async () => {
    const session = await launchPecie()
    const { page } = session
    const root = page.locator('html')
    try {
      await page.getByRole('button', { name: 'Settings' }).click()
      const dialog = page.getByRole('dialog', { name: 'Settings' })
      await dialog.getByLabel('Theme').selectOption('dark')
      await dialog.getByLabel('Interface zoom').selectOption('125')
      await expect(root).toHaveAttribute('data-theme', 'dark')
      await expect(root).toHaveAttribute('data-ui-zoom', '125')

      await dialog.getByRole('button', { name: 'Cancel' }).click()
      await expect(dialog).toHaveCount(0)
      await expect(root).toHaveAttribute('data-theme', 'light')
      await expect(root).toHaveAttribute('data-ui-zoom', '100')

      await page.getByRole('button', { name: 'Settings' }).click()
      await dialog.getByLabel('Theme').selectOption('dark')
      await dialog.getByLabel('Interface zoom').selectOption('125')
      await dialog.getByRole('button', { name: 'Save' }).click()
      await expect(dialog).toHaveCount(0)
      await expect(root).toHaveAttribute('data-theme', 'dark')
      const saved = JSON.parse(await readFile(path.join(session.home, '.pecie', 'app-settings.json'), 'utf8')) as { theme: string; uiZoom: number }
      expect(saved).toMatchObject({ theme: 'dark', uiZoom: 125 })
    } finally {
      await session.close()
    }
  })

  test('switches the interface through all eight languages', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      let current = LOCALES.at(-1)!
      for (const next of LOCALES) {
        await page.getByRole('button', { name: current.settings, exact: true }).click()
        await page.getByRole('dialog', { name: current.settings }).locator(`select:has(option[value="${next.code}"])`).selectOption(next.code)
        // The dialog previews the chosen language before it is saved.
        const dialog = page.getByRole('dialog', { name: next.settings })
        await dialog.getByRole('button', { name: next.save, exact: true }).click()
        await expect(dialog).toHaveCount(0)
        await expect(page.locator('html')).toHaveAttribute('lang', next.code)
        await expect(page.getByRole('button', { name: next.settings, exact: true })).toBeVisible()
        await page.getByRole('button', { name: next.infoButton ?? 'Info', exact: true }).click()
        await expect(page.getByRole('dialog', { name: next.info })).toBeVisible()
        await page.keyboard.press('Escape')
        current = next
      }
    } finally {
      await session.close()
    }
  })

  test('opens the guide center sections and the app info', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      await page.getByRole('button', { name: 'Info', exact: true }).click()
      const info = page.getByRole('dialog', { name: 'App info' })
      await expect(info).toContainText(/\d+\.\d+\.\d+/)
      await page.keyboard.press('Escape')
      await expect(info).toHaveCount(0)

      await page.getByRole('button', { name: 'Quick guide' }).click()
      const guide = page.getByRole('dialog', { name: 'Guide Center' })
      const sections = guide.getByRole('complementary', { name: 'Guide sections' })
      for (const [section, intro] of [
        ['Manual', 'Every function of Pecie, chapter by chapter: what it is for, how to use it and what is useful to know.'],
        ['Shortcuts', 'Keyboard shortcuts for writing, formatting and moving through the structure.']
      ]) {
        await sections.getByRole('button', { name: section }).click()
        await expect(sections.getByRole('button', { name: section })).toHaveAttribute('aria-current', 'page')
        await expect(guide.getByText(intro)).toBeVisible()
      }
      await expect(guide.getByText('Bold', { exact: true })).toBeVisible()
      await expect(guide.locator('kbd', { hasText: 'Ctrl+B' })).toBeVisible()

      // The manual: chapters to jump to, topics that open, and a search that finds a function by its words.
      await sections.getByRole('button', { name: 'Manual' }).click()
      await expect(guide.getByRole('navigation', { name: 'Chapters' }).getByRole('button')).toHaveCount(7)
      const search = guide.getByRole('searchbox', { name: 'Search the manual' })
      await search.fill('milestone')
      const timeline = guide.locator('details[data-topic="timeline"]')
      await expect(timeline).toHaveAttribute('open', '')
      await expect(timeline.getByText('Create milestone', { exact: true })).toBeVisible()
      await expect(guide.locator('details[data-topic="fonts"]')).toHaveCount(0)
      await search.fill('zzzz-nothing')
      await expect(guide.getByRole('status')).toHaveText('No topic matches your search.')
      await search.fill('')
      const firstRun = guide.locator('details[data-topic="firstRun"]')
      await firstRun.locator('summary').click()
      await expect(firstRun.getByRole('heading', { name: 'How to do it' })).toBeVisible()
      await sections.getByRole('button', { name: 'Markdown Guide' }).click()
      await expect(sections.getByRole('button', { name: 'Markdown Guide' })).toHaveAttribute('aria-current', 'page')
      await expect(guide.locator('.guide-section h3').first()).toBeVisible()
      expect(await guide.locator('.guide-card').count()).toBeGreaterThan(5)
    } finally {
      await session.close()
    }
  })

  test('asks inside the app before clearing local data, and does nothing on cancel', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      await createProject(session, 'Privacy Story')
      await page.getByRole('button', { name: 'More actions' }).click()
      await page.getByRole('menuitem', { name: 'Settings' }).click()
      const dialog = page.getByRole('dialog', { name: 'Settings' })
      const clearLogs = dialog.getByRole('button', { name: 'Clear local logs' })
      await clearLogs.scrollIntoViewIfNeeded()

      await clearLogs.click()
      const confirm = page.getByRole('alertdialog', { name: 'Delete this local data?' })
      await expect(confirm).toContainText('Clear local logs')
      await confirm.getByRole('button', { name: 'Cancel' }).click()
      await expect(confirm).toHaveCount(0)
      await expect(dialog.getByText(/Action “Clear local logs” completed/)).toHaveCount(0)

      await clearLogs.click()
      await confirm.getByRole('button', { name: 'Clear local logs' }).click()
      await expect(dialog.getByText(/Action “Clear local logs” completed/)).toBeVisible()
    } finally {
      await session.close()
    }
  })
})
