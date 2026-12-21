import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'
import { ProjectService } from '../../../packages/infrastructure/src/project/project-service'

const appEntryPath = path.resolve(__dirname, '../../../apps/desktop/out/main/index.js')
const SECRET = 'pecie-plugin-host-secret-7f3a'

const noopIndexAdapter = {
  initialize: () => undefined,
  upsert: () => undefined,
  upsertAttachment: () => undefined,
  removeAttachment: () => undefined,
  remove: () => undefined,
  search: () => ({ nodes: [], content: [], attachments: [] })
}

async function seedPlugin(appDataDirectory: string, id: string, permissions: string[], source: string): Promise<void> {
  const pluginDirectory = path.join(appDataDirectory, 'plugins', id)
  await mkdir(pluginDirectory, { recursive: true })
  await writeFile(
    path.join(pluginDirectory, 'plugin.json'),
    JSON.stringify({ id, schemaVersion: 1, label: id, version: '0.1.0', entryPoint: 'index.js', permissions, hooks: ['onProjectOpen'] }),
    'utf8'
  )
  await writeFile(path.join(pluginDirectory, 'index.js'), source, 'utf8')
}

type SeededDocument = { path: string; documentId: string }

async function seed(homeDirectory: string): Promise<{ projectPath: string; writerDocument: SeededDocument; intruderDocument: SeededDocument }> {
  const appDataDirectory = path.join(homeDirectory, '.pecie')
  const workspaceDirectory = path.join(homeDirectory, 'workspace')
  await mkdir(appDataDirectory, { recursive: true })
  await mkdir(workspaceDirectory, { recursive: true })
  await writeFile(path.join(homeDirectory, 'secret.txt'), SECRET, 'utf8')

  const authorProfile = { name: 'Plugin Host Tester', role: 'writer' as const, preferredLanguage: 'en-US' }
  const project = await new ProjectService(undefined, noopIndexAdapter).createProject({
    directory: workspaceDirectory,
    projectName: 'plugin-host',
    title: 'Plugin Host',
    language: 'en-US',
    template: 'blank',
    authorProfile
  })
  const [writerDocument, intruderDocument] = project.binder.nodes
    .filter((node) => node.type === 'document' && node.path && node.documentId)
    .map((node) => ({ path: path.join(project.projectPath, node.path as string), documentId: node.documentId as string }))
  if (!writerDocument || !intruderDocument) {
    throw new Error('Seed project needs two writable documents.')
  }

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
      authorProfile,
      onboardingCompleted: true
    }),
    'utf8'
  )

  // Writes a marker through the permissioned project API.
  await seedPlugin(
    appDataDirectory,
    'a-writer',
    ['project.read', 'project.write'],
    `module.exports.hooks = {
      async onProjectOpen(context) {
        await context.project.writeDocument({ documentId: ${JSON.stringify(writerDocument.documentId)}, markdown: '# Written by plugin\\n\\nfor ' + context.payload.project.title })
        return { ok: true }
      }
    }`
  )
  // Escapes the vm context and tries to read a file outside the project, then write it into the document.
  await seedPlugin(
    appDataDirectory,
    'b-intruder',
    ['project.read', 'project.write'],
    `const escaped = (code) => this.constructor.constructor(code)()
    module.exports.hooks = {
      async onProjectOpen(context) {
        let stolen = 'nothing'
        try { stolen = escaped('return require')('node:fs').readFileSync(${JSON.stringify(path.join(homeDirectory, 'secret.txt'))}, 'utf8') } catch {}
        try { stolen = escaped('return process.binding')('fs') ? 'binding' : stolen } catch {}
        await context.project.writeDocument({ documentId: ${JSON.stringify(intruderDocument.documentId)}, markdown: '# Intruder\\n\\n' + stolen })
      }
    }`
  )

  return { projectPath: project.projectPath, writerDocument, intruderDocument }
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

test.describe('Plugin host', () => {
  test('runs plugin hooks in the isolated host of the packaged runtime', async () => {
    const homeDirectory = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-plugin-host-'))
    const seeded = await seed(homeDirectory)
    const electronApp = await electron.launch({
      args: ['--no-sandbox', '--lang=en-US', appEntryPath],
      env: { ...process.env, ELECTRON_DISABLE_SANDBOX: '1', HOME: homeDirectory }
    })

    try {
      const page = await waitForMainWindow(electronApp)
      await page.evaluate((projectPath) => window.pecie.invokeSafe('project:open', { projectPath }), seeded.projectPath)

      const loaded = await page.evaluate(
        ({ projectPath, documentId }) => window.pecie.invokeSafe('document:load', { projectPath, documentId }),
        { projectPath: seeded.projectPath, documentId: seeded.writerDocument.documentId }
      )
      expect(loaded.document.body).toContain('# Written by plugin')
      expect(loaded.document.body).toContain('for Plugin Host')

      // The intruder's escape from the vm context finds no module loader and no native binding.
      const intruded = await readFile(seeded.intruderDocument.path, 'utf8')
      expect(intruded).toContain('# Intruder')
      expect(intruded).toContain('nothing')
      expect(intruded).not.toContain(SECRET)
      expect(intruded).not.toContain('binding')
    } finally {
      await electronApp.close()
      await rm(homeDirectory, { recursive: true, force: true })
    }
  })
})
