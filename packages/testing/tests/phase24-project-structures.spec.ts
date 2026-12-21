import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { buildPackArchive } from '../../pack-contract/src/index'
import { createProject, launchPecie, stubOpenDialog, type PecieSession } from './support/pecie-app'

const structure = (language: string, name: string, first: string): Record<string, unknown> => ({
  format: 'pecie-binder-starter',
  formatVersion: 1,
  id: 'newsletter',
  language,
  name,
  description: 'A monthly issue with an opening, stories and dates.',
  documentKind: 'journal',
  nodes: [
    { type: 'document', title: first, body: '# {title}\n\nEdited by {author}.\n' },
    { type: 'folder', title: 'Stories', children: [{ type: 'document', title: 'First story' }] }
  ]
})

async function writePack(folder: string, name: string, structures: unknown[]): Promise<string> {
  const { archive } = await buildPackArchive(
    {
      format: 'pecie-template-pack',
      formatVersion: 1,
      id: `org.example.${name}`,
      version: '1.0.0',
      title: 'School press',
      publisher: { name: 'Example' },
      license: 'MIT',
      compatibility: { pecie: '>=0.2.0 <1.0.0' },
      textStyles: [{ id: 'kicker', name: 'Kicker', kind: 'paragraph', look: { italic: true } }]
    },
    new Map(
      structures.map((value, index) => [
        `structures/${index}.json`,
        { kind: 'binder-starter' as const, bytes: new TextEncoder().encode(JSON.stringify(value)) }
      ])
    )
  )
  const file = path.join(folder, `${name}.pe-template`)
  await writeFile(file, archive)
  return file
}

async function openPacks({ page }: PecieSession) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const settings = page.getByRole('dialog', { name: 'Settings' })
  await settings.getByRole('button', { name: 'Template packs' }).first().click()
  return { settings, section: settings.locator('#settings-section-template-packs') }
}

test('starts a new project from a structure that a pack brings', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-structures-'))
  const session = await launchPecie()
  const { page } = session
  try {
    const broken = await writePack(folder, 'broken', [{ ...structure('en-US', 'Broken', 'Opening'), nodes: [] }])
    const press = await writePack(folder, 'press', [
      structure('it-IT', 'Bollettino', 'Apertura'),
      structure('en-US', 'Newsletter', 'Opening page')
    ])
    const card = page.locator('[data-structure-id="newsletter"]')
    await expect(page.getByRole('radio', { name: /^Custom Blank/ })).toBeVisible()
    await expect(card).toHaveCount(0)

    const install = await openPacks(session)
    await stubOpenDialog(session, [broken])
    await install.section.getByRole('button', { name: 'Install a pack…' }).click()
    await expect(install.section.getByRole('alert')).toContainText('This pack cannot be installed:')
    await stubOpenDialog(session, [press])
    await install.section.getByRole('button', { name: 'Install a pack…' }).click()
    await expect(install.section.locator('[data-pack-id="org.example.press"]')).toContainText('For new projects: Newsletter')
    await install.settings.getByRole('button', { name: 'Cancel' }).click()
    await expect(install.settings).toHaveCount(0)

    // The new card is there at once, and choosing it tells where it comes from.
    await card.click()
    await expect(card).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(1)
    const guidance = page.locator('.template-guidance-card')
    await expect(guidance).toContainText('Newsletter')
    await expect(guidance).toContainText('School press')
    await expect(guidance).toContainText('Not signed: the publisher is not verified')

    const projectPath = await createProject(session, 'April Issue', /^Newsletter/)
    await page.getByRole('button', { name: 'Show structure' }).click()
    await expect(page.getByRole('treeitem', { name: 'First story' })).toBeVisible()
    await page.getByRole('treeitem', { name: 'Opening page' }).first().click()
    await expect(page.locator('.monaco-editor').first()).toContainText('# April Issue')
    expect(await readFile(path.join(projectPath, 'docs/chapters/001-opening-page.md'), 'utf8')).toContain('Edited by E2E Writer.')
    expect(JSON.parse(await readFile(path.join(projectPath, 'project.json'), 'utf8')).documentKind).toBe('journal')

    // The pack's text styles are in the new project without adding the pack by hand.
    const tools = page.getByRole('button', { name: 'Writing assistance tools' })
    if ((await tools.getAttribute('aria-pressed')) !== 'true') await tools.click()
    await expect(page.getByRole('combobox', { name: 'Text style' }).locator('option', { hasText: 'Kicker' })).toHaveCount(1)
  } finally {
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})

test('goes back to the templates of Pecie when the pack of the chosen structure is removed', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-structures-'))
  const session = await launchPecie()
  const { page } = session
  try {
    const { settings, section } = await openPacks(session)
    await stubOpenDialog(session, [await writePack(folder, 'press', [structure('en-US', 'Newsletter', 'Opening page')])])
    await section.getByRole('button', { name: 'Install a pack…' }).click()
    await expect(section.locator('[data-pack-id]')).toHaveCount(1)
    await settings.getByRole('button', { name: 'Cancel' }).click()
    const card = page.locator('[data-structure-id="newsletter"]')
    await card.click()

    const again = await openPacks(session)
    await again.section.getByRole('button', { name: 'Remove', exact: true }).first().click()
    await page.getByRole('alertdialog', { name: 'Remove template pack' }).getByRole('button', { name: 'Remove' }).click()
    await expect(again.section.locator('[data-pack-id]')).toHaveCount(0)
    await again.settings.getByRole('button', { name: 'Cancel' }).click()

    await expect(card).toHaveCount(0)
    await expect(page.getByRole('radio', { name: /^Custom Blank/ })).toHaveAttribute('aria-checked', 'true')
  } finally {
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})
