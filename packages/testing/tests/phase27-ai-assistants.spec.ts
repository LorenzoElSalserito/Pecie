import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { startAssistant, type Assistant } from './support/assistant'
import { controlKey, createProject, launchPecie, type PecieSession } from './support/pecie-app'

const SHOTS = process.env.PECIE_SHOTS

const openSettings = async (page: Page): Promise<void> => {
  // On the first screen a button, in a project a command of the menu.
  const menu = page.getByRole('button', { name: 'More actions' })
  await page.getByRole('button', { name: 'Settings', exact: true }).or(menu).first().waitFor()
  if (await menu.isVisible()) {
    await menu.click()
    await page.getByRole('menuitem', { name: 'Settings' }).click()
  } else {
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
  }
  await page.getByRole('navigation', { name: 'Settings sections' }).getByRole('button', { name: 'AI assistants' }).click()
}
const section = (page: Page) => page.locator('#settings-section-assistants')

/** Gives access in Settings and starts the server from the configuration shown there. */
async function connect(page: Page, access: 'Read' | 'Read and write'): Promise<Assistant> {
  await openSettings(page)
  await section(page).getByRole('tab', { name: access, exact: true }).click()
  // Open by themselves only when the project has just been turned on.
  const others = section(page).getByRole('tab', { name: 'Others' })
  await section(page).locator('details').waitFor()
  if (!(await others.isVisible())) await section(page).getByText('Connect an assistant').click()
  await others.click()
  const { mcpServers } = JSON.parse(await section(page).locator('pre').innerText())
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Cancel' }).click()
  return startAssistant(Object.values(mcpServers)[0] as Parameters<typeof startAssistant>[0])
}

const json = async (assistant: Assistant, name: string, args?: Record<string, unknown>) => JSON.parse((await assistant.call(name, args))[0])
const editor = (page: Page) => page.locator('.monaco-editor .view-lines').first()

test.describe('AI assistants', () => {
  let session: PecieSession
  let assistant: Assistant | undefined
  test.beforeEach(async () => {
    session = await launchPecie()
  })
  test.afterEach(async () => {
    await assistant?.close()
    assistant = undefined
    await session.close()
  })

  test('share nothing until a project is turned on, and stop at once when it is turned off', async () => {
    const { page, home } = session
    await openSettings(page)
    await expect(section(page).getByText('Open a project first: it will appear here.')).toBeVisible()
    await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Cancel' }).click()

    const projectPath = await createProject(session, 'The harbour')
    await openSettings(page)
    await expect(section(page).getByRole('tab', { name: 'Off' })).toHaveAttribute('aria-selected', 'true')
    await expect(section(page).locator('pre')).toHaveCount(0)
    await section(page).getByRole('tab', { name: 'Read', exact: true }).click()
    await expect(section(page).locator('pre')).toContainText('claude mcp add --scope user pecie-the-harbour')
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'assistants-light.png') })
    await section(page).getByRole('button', { name: 'Copy' }).click()
    await expect(section(page).getByRole('button', { name: 'Copied' })).toBeVisible()
    expect(await session.app.evaluate(({ clipboard }) => clipboard.readText())).toBe(await section(page).locator('pre').innerText())
    // Kept without Save, and in a file of its own.
    await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Cancel' }).click()
    expect(JSON.parse(await readFile(path.join(home, '.pecie/assistants.json'), 'utf8')).projects).toEqual([{ projectPath, access: 'read' }])

    assistant = await connect(page, 'Read')
    expect(await assistant.tools()).not.toContain('update_document')
    const { items, project } = await json(assistant, 'list_documents')
    expect(project.title).toBe('The harbour')
    const page1 = items.find((item: { type: string }) => item.type === 'page')
    expect((await assistant.call('read_document', { document_id: page1.document_id }))[1]).not.toBe('')
    await expect(assistant.call('update_document', { document_id: page1.document_id, revision: 'x', text: 'y' })).rejects.toThrow('Unknown tool')

    await openSettings(page)
    await section(page).getByRole('tab', { name: 'Off' }).click()
    await expect(section(page).locator('pre')).toHaveCount(0)
    await expect(assistant.tools()).rejects.toThrow('does not share this project')
    expect(await assistant.exited).toBe(1)
  })

  test('write in the open project: the window follows, and the Timeline keeps what was there', async () => {
    const { page } = session
    await createProject(session, 'The harbour')
    await page.getByRole('button', { name: 'Show structure' }).click()
    await page.getByRole('treeitem').filter({ hasText: 'Project sheet' }).first().click()
    await page.locator('.monaco-editor').first().click()
    await page.keyboard.press(`${controlKey}+a`)
    // Saved by itself, without a version in the Timeline: the assistant has to leave one before its change.
    await page.keyboard.type('The harbour wakes at dawn.')
    const reader = (assistant = await connect(page, 'Read and write'))

    // A page the person is looking at.
    const find = async (): Promise<Array<{ document_id: string }>> => (await json(reader, 'search_project', { query: 'wakes dawn' })).pages
    await expect.poll(async () => (await find()).length).toBe(1)
    const pages = await find()
    const [head] = await assistant.call('read_document', { document_id: pages[0].document_id })
    await assistant.call('update_document', {
      document_id: pages[0].document_id,
      revision: JSON.parse(head).revision,
      replacements: [{ find: 'at dawn', replace: 'before dawn' }]
    })
    await expect(editor(page)).toContainText('The harbour wakes before dawn.')
    await expect(page.getByText('Document updated by an AI assistant.').first()).toBeVisible()

    // A new page, which the search of the app finds as well.
    await assistant.call('create_document', { title: 'Night shift', text: 'The lamplighter counts the boats.' })
    await expect(page.getByRole('treeitem').filter({ hasText: 'Night shift' })).toBeVisible()
    await page.getByRole('button', { name: 'Global search' }).click()
    const search = page.getByRole('dialog', { name: 'Global search' })
    await search.locator('input').first().fill('lamplighter')
    await expect(search.locator('.global-search-item', { hasText: 'Night shift' }).first()).toBeVisible()
    await page.keyboard.press('Escape')

    await page.getByRole('tab', { name: 'Timeline' }).click()
    for (const label of ['Before the AI assistant’s changes', 'AI assistant: Night shift']) {
      await expect(page.getByText(label).first()).toBeVisible()
    }
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'assistants-timeline.png') })
  })

  test('keep what is typed while their change is on its way to the page', async () => {
    const { page } = session
    await createProject(session, 'The harbour')
    await page.getByRole('button', { name: 'Show structure' }).click()
    await page.getByRole('treeitem').filter({ hasText: 'Project sheet' }).first().click()
    assistant = await connect(page, 'Read and write')
    const { items } = await json(assistant, 'list_documents')
    const sheet = items.find((item: { title: string }) => item.title === 'Project sheet')
    const [head] = await assistant.call('read_document', { document_id: sheet.document_id })
    // Every page takes a while to load, as on a slow disk, so typing lands in the middle of it.
    await session.app.evaluate(({ ipcMain }) => {
      const handlers = (ipcMain as unknown as { _invokeHandlers: Map<string, (...args: unknown[]) => unknown> })._invokeHandlers
      const load = handlers.get('document:load')
      if (!load) throw new Error('document:load is not registered')
      handlers.set('document:load', async (...args: unknown[]) => {
        await new Promise((resolve) => setTimeout(resolve, 1500))
        return load(...args)
      })
    })
    await page.locator('.monaco-editor').first().click()
    await page.keyboard.press('Control+End')
    await assistant.call('update_document', { document_id: sheet.document_id, revision: JSON.parse(head).revision, text: 'Other words.' })
    await expect(page.getByText('Loading document').first()).toBeVisible()
    await page.keyboard.type(' Typed meanwhile.')
    await expect(page.getByText('An AI assistant changed this document while you were writing.').first()).toBeVisible()
    await expect(editor(page)).toContainText('Typed meanwhile.')
    await expect
      .poll(async () => (await assistant?.call('read_document', { document_id: sheet.document_id }))?.[1])
      .toContain('Typed meanwhile.')
  })

  test('say so when the text of the person takes the place of theirs, not when only the details change', async () => {
    const { page } = session
    await createProject(session, 'The harbour')
    await page.getByRole('button', { name: 'Show structure' }).click()
    await page.getByRole('treeitem').filter({ hasText: 'Project sheet' }).first().click()
    const reader = (assistant = await connect(page, 'Read and write'))
    await reader.call('create_document', { title: 'Dawn', text: 'The first boat leaves.' })
    const { items } = await json(reader, 'list_documents')
    const id = items.find((item: { title: string }) => item.title === 'Project sheet').document_id
    // A save waits until the test lets it go, as when the assistant holds the turn.
    await session.app.evaluate(({ ipcMain }) => {
      const handlers = (ipcMain as unknown as { _invokeHandlers: Map<string, (...args: unknown[]) => unknown> })._invokeHandlers
      const save = handlers.get('document:save')
      if (!save) throw new Error('document:save is not registered')
      const gate = globalThis as typeof globalThis & { letGo?: () => void }
      handlers.set('document:save', async (...args: unknown[]) => {
        await new Promise<void>((resolve) => (gate.letGo = resolve))
        gate.letGo = undefined
        return save(...args)
      })
    })
    const whileSaving = async (words: string, change: () => Promise<unknown>): Promise<void> => {
      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press('Control+End')
      await page.keyboard.type(words)
      const waiting = () => session.app.evaluate(() => typeof (globalThis as { letGo?: () => void }).letGo === 'function')
      await expect.poll(waiting).toBe(true)
      await change()
      await session.app.evaluate(() => (globalThis as { letGo?: () => void }).letGo?.())
      await expect.poll(async () => (await reader.call('read_document', { document_id: id }))[1]).toContain(words.trim())
      await expect(page.getByText('Loading document')).toHaveCount(0)
    }
    const notice = page.getByText('An AI assistant changed this document while you were writing.')

    await whileSaving(' First addition.', () => reader.call('set_page_details', { document_id: id, status: 'final' }))
    await expect(page.getByText('Document loaded.').first()).toBeVisible()
    await expect(notice).toHaveCount(0)

    await whileSaving(' Second addition.', async () => {
      const [head] = await reader.call('read_document', { document_id: id })
      await reader.call('update_document', { document_id: id, revision: JSON.parse(head).revision, text: 'Other words.' })
      await reader.call('set_page_details', { document_id: id, status: 'draft' })
    })
    await expect(notice.first()).toBeVisible()
    await expect(editor(page)).toContainText('Second addition.')

    // The same, with another page on the screen when it is known: the notice names the page.
    await whileSaving(' Third addition.', async () => {
      await page.getByRole('treeitem').filter({ hasText: 'Dawn' }).first().click()
      const [head] = await reader.call('read_document', { document_id: id })
      await reader.call('update_document', { document_id: id, revision: JSON.parse(head).revision, text: 'More other words.' })
    })
    await expect(page.getByText('Project sheet: An AI assistant changed this document while you were writing.').first()).toBeVisible()
    await expect(editor(page)).not.toContainText('Third addition.')
  })

  test('never take away what the person is writing', async () => {
    const { page } = session
    await createProject(session, 'The harbour')
    await page.getByRole('button', { name: 'Show structure' }).click()
    await page.getByRole('treeitem').filter({ hasText: 'Project sheet' }).first().click()
    assistant = await connect(page, 'Read and write')
    const { items } = await json(assistant, 'list_documents')
    const sheet = items.find((item: { title: string }) => item.title === 'Project sheet')
    const [head] = await assistant.call('read_document', { document_id: sheet.document_id })
    await page.locator('.monaco-editor').first().click()
    await page.keyboard.press(`${controlKey}+a`)
    const typing = page.keyboard.type('What the person writes, letter after letter, without a pause.', { delay: 40 })
    await page.waitForTimeout(300)
    // Either the change arrives while the text is not saved yet, or the page is no longer the one it read.
    await assistant.call('update_document', { document_id: sheet.document_id, revision: JSON.parse(head).revision, text: 'Other words.' }).catch(() => undefined)
    await typing
    await expect(editor(page)).toContainText('What the person writes, letter after letter, without a pause.')
    await expect
      .poll(async () => (await assistant?.call('read_document', { document_id: sheet.document_id }))?.[1])
      .toContain('What the person writes, letter after letter, without a pause.')
  })

  test('answer with Pecie closed, and export', async () => {
    const { page, app } = session
    const projectPath = await createProject(session, 'The harbour')
    assistant = await connect(page, 'Read and write')
    await assistant.call('create_document', { title: 'Night shift', text: 'The lamplighter counts the boats.' })
    await app.close()
    const { milestone_id: milestone } = await json(assistant, 'create_milestone', { label: 'First draft' })
    expect((await json(assistant, 'list_milestones'))[0]).toMatchObject({ milestone_id: milestone, label: 'First draft' })
    const refusal = await assistant.call('export_project', { profile_id: 'none' }).catch((error: Error) => error.message)
    const profile = String(refusal).match(/([\w-]*docx[\w-]*) \(/)?.[1]
    const { file } = await json(assistant, 'export_project', { profile_id: profile })
    expect((await readFile(path.join(projectPath, file))).subarray(0, 2).toString()).toBe('PK')
    expect(await assistant.close()).toBe(0)
  })
})

test('the rules of the organisation can keep AI assistants out', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-assistant-rules-'))
  const policyFile = path.join(folder, 'policy.json')
  process.env.PECIE_POLICY_FILE = policyFile
  const session = await launchPecie()
  try {
    await createProject(session, 'The harbour')
    const assistant = await connect(session.page, 'Read')
    expect(await assistant.tools()).toContain('read_document')
    await writeFile(policyFile, JSON.stringify({ format: 'pecie-policy', formatVersion: 1, organization: 'Example University', assistants: 'none' }))
    await expect(assistant.tools()).rejects.toThrow('does not share this project')
    await openSettings(session.page)
    await expect(section(session.page).getByText('AI assistants are not allowed.')).toBeVisible()
    await expect(section(session.page).getByText('Rules set by Example University for this computer.')).toBeVisible()
    await expect(section(session.page).getByRole('tab')).toHaveCount(0)
  } finally {
    delete process.env.PECIE_POLICY_FILE
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})

test('the window opens and the splash goes away even when the first frame never comes', async () => {
  const session = await launchPecie({ entry: path.join(__dirname, 'support/launch-no-frame.cjs') })
  try {
    await expect
      .poll(() =>
        session.app.evaluate(({ BrowserWindow }) =>
          BrowserWindow.getAllWindows().map((window) => [window.webContents.getURL().split(':')[0], window.isVisible()])
        )
      )
      .toEqual([['file', true]])
  } finally {
    await session.close()
  }
})
