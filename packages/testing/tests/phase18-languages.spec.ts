import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { launchPecie, type PecieSession } from './support/pecie-app'

type BinderFile = { nodes: Array<{ id: string; title: string; path?: string }> }

async function createdProject(session: PecieSession): Promise<{ binder: BinderFile; read: (nodeId: string) => Promise<string> }> {
  const folder = (await readdir(session.workspace)).find((name) => name.endsWith('.pe'))
  if (!folder) throw new Error('Project folder was not created.')
  const projectPath = path.join(session.workspace, folder)
  const binder = JSON.parse(await readFile(path.join(projectPath, 'binder.json'), 'utf8')) as BinderFile
  return {
    binder,
    read: async (nodeId) => readFile(path.join(projectPath, binder.nodes.find((node) => node.id === nodeId)?.path ?? ''), 'utf8')
  }
}

test.describe('Languages of the suite', () => {
  test('in Polish the interface and a new project speak Polish', async () => {
    const session = await launchPecie({ settings: { locale: 'pl-PL', authorProfile: { name: 'Ada Pisarka', role: 'writer', preferredLanguage: 'pl-PL' } } })
    const { page } = session
    try {
      await expect(page.locator('html')).toHaveAttribute('lang', 'pl-PL')
      await page.getByLabel('Tytuł projektu').fill('Światła portu')
      await page.getByRole('radio', { name: /^Praca dyplomowa/ }).click()
      await page.getByRole('button', { name: 'Zacznij pisać' }).click()
      await expect(page.getByRole('button', { name: 'Eksportuj' }).first()).toBeVisible()

      const project = await createdProject(session)
      expect(project.binder.nodes.find((node) => node.id === 'intro')?.title).toBe('Wstęp')
      expect(project.binder.nodes.find((node) => node.id === 'thesis-hub')?.title).toBe('Centrum pisania')
      const titlePage = await project.read('title-page')
      expect(titlePage).toContain('# Strona tytułowa')
      expect(titlePage).toContain('**Tytuł pracy:** Światła portu')
      expect(titlePage).toContain('**Student:** Ada Pisarka')
    } finally {
      await session.close()
    }
  })

  test('an English interface can start a project written in Dutch', async () => {
    const session = await launchPecie()
    const { page } = session
    try {
      await page.getByLabel('Project title').fill('Havenlichten')
      await page.getByRole('radio', { name: /^Custom Blank/ }).click()
      await page.getByLabel('Project language').selectOption({ label: 'Nederlands' })
      await page.getByRole('button', { name: 'Start writing' }).click()
      await expect(page.getByRole('button', { name: 'Export' }).first()).toBeVisible()

      const project = await createdProject(session)
      expect(project.binder.nodes.find((node) => node.id === 'opening-document')?.title).toBe('Begindocument')
      expect(await project.read('opening-document')).toContain('Begin hier')
      expect(await project.read('project-sheet')).toContain('**Projecttitel:** Havenlichten')
      // The interface itself stays in English.
      await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
    } finally {
      await session.close()
    }
  })
})
