import { generateKeyPairSync, sign } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import {
  buildPackArchive,
  canonicalPackManifestBytes,
  publisherKeyId,
  writePackArchive,
  type PluginPackManifest
} from '../../pack-contract/src/index'
import { createProject, launchPecie, stubOpenDialog } from './support/pecie-app'

const ID = 'org.example.opening-line'

test('installs a signed plugin after showing what it does, runs it, and stops it when its files change', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-plugin-packs-'))
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const rawKey = new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32))
  const encoder = new TextEncoder()

  async function writePack(version: string, documentId: string, signed: boolean): Promise<string> {
    const source = encoder.encode(`module.exports.hooks = {
      async onProjectOpen({ project, payload }) {
        await project.writeDocument({ documentId: ${JSON.stringify(documentId)}, markdown: 'Plugin ${version} in ' + payload.project.title })
      }
    }`)
    const { manifest } = await buildPackArchive<PluginPackManifest>(
      {
        format: 'pecie-plugin-pack',
        formatVersion: 1,
        id: ID,
        version,
        title: 'Opening line',
        description: 'Writes the first line of the project.',
        publisher: { name: 'Name in the pack' },
        license: 'MIT',
        compatibility: { pecie: '>=0.2.0 <1.0.0' },
        plugin: { entryPoint: 'index.js', permissions: ['project.write'], hooks: ['onProjectOpen'] }
      },
      new Map([['index.js', { kind: 'plugin-code', bytes: source }]])
    )
    const value = sign(null, canonicalPackManifestBytes(manifest), privateKey).toString('base64')
    const written = signed
      ? { ...manifest, signature: { algorithm: 'ed25519', keyId: await publisherKeyId(rawKey), value } }
      : manifest
    const file = path.join(folder, `${version}-${signed}.pe-plugin`)
    await writeFile(
      file,
      await writePackArchive(new Map([['pack.json', encoder.encode(JSON.stringify(written))], ['index.js', source]]))
    )
    return file
  }

  const keyFile = path.join(folder, 'publisher.json')
  await writeFile(
    keyFile,
    JSON.stringify({
      format: 'pecie-publisher-key',
      formatVersion: 1,
      name: 'Example University',
      algorithm: 'ed25519',
      publicKey: Buffer.from(rawKey).toString('base64')
    })
  )

  const session = await launchPecie()
  const { page } = session
  try {
    const projectPath = await createProject(session, 'Harbour')
    const binder = JSON.parse(await readFile(path.join(projectPath, 'binder.json'), 'utf8')) as {
      nodes: { type: string; documentId?: string; path?: string }[]
    }
    const target = binder.nodes.find((node) => node.type === 'document' && node.documentId && node.path)!
    const text = () => readFile(path.join(projectPath, target.path!), 'utf8')
    const reopen = () =>
      page.evaluate(async (project) => {
        await window.pecie.invokeSafe('project:open', { projectPath: project })
      }, projectPath)

    await page.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    const section = settings.locator('#settings-section-plugins')
    const card = section.locator(`[data-plugin-id="${ID}"]`)
    const choose = async (file: string): Promise<void> => {
      await stubOpenDialog(session, [file])
      await section.getByRole('button', { name: 'Install a plugin…' }).click()
    }
    const consent = page.getByRole('alertdialog', { name: 'Install “Opening line”?' })

    // Nothing is installed until the person agrees, and the dialog says what the plugin does.
    const first = await writePack('1.0.0', target.documentId!, true)
    await choose(first)
    await expect(consent).toContainText('The text of any document in the open project.')
    await expect(consent).toContainText('When you open a project')
    await expect(consent).toContainText('Install it only if you know where it comes from.')
    await expect(consent.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(consent).toBeHidden()
    await expect(card).toHaveCount(0)

    await choose(first)
    await consent.getByRole('button', { name: 'Install plugin' }).click()
    await expect(section.locator('.template-pack-outcome')).toContainText('“Opening line” 1.0.0 is installed.')
    await expect(card).toContainText('Signed with a key you have not added')
    await reopen()
    expect(await text()).toContain('Plugin 1.0.0 in Harbour')

    // With the key of its publisher the plugin is verified, and nobody else can replace it.
    await settings.getByRole('button', { name: 'Template packs' }).first().click()
    await stubOpenDialog(session, [keyFile])
    await settings.getByRole('button', { name: 'Add a key…' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Trust this publisher' }).click()
    await expect(settings.getByText('“Example University” is now a trusted publisher.')).toBeVisible()
    await section.getByRole('button', { name: 'Refresh plugins' }).click()
    await expect(card).toContainText('By Example University')
    await expect(card).toContainText('Verified: signed by a publisher you trust')
    await choose(await writePack('1.1.0', target.documentId!, false))
    await expect(section.locator('.template-pack-outcome[role="alert"]')).toContainText('remove the installed pack first')
    await choose(await writePack('1.1.0', target.documentId!, true))
    await expect(consent).toContainText('It replaces version 1.0.0')
    await expect(consent).not.toContainText('Install it only if you know where it comes from.')
    await consent.getByRole('button', { name: 'Install plugin' }).click()
    await expect(card).toContainText('Version 1.1.0')
    await card.getByRole('button', { name: 'Go back to version 1.0.0' }).click()
    await expect(card).toContainText('Version 1.0.0')

    // Files changed behind Pecie's back: the plugin is stopped, and says why.
    const installed = path.join(session.home, '.pecie', 'plugins', ID, 'index.js')
    const source = await readFile(installed, 'utf8')
    await writeFile(installed, source.replace('Plugin 1.0.0', 'Altered'))
    await reopen()
    expect(await text()).not.toContain('Altered')
    await section.getByRole('button', { name: 'Refresh plugins' }).click()
    await expect(card).toContainText('so it does not run')
    await expect(card.getByRole('button', { name: 'Disable plugin' })).toHaveCount(0)

    // A template pack, or any other file, is no plugin.
    await choose(keyFile)
    await expect(section.locator('.template-pack-outcome[role="alert"]')).toContainText('The file is not a Pecie plugin.')

    await card.getByRole('button', { name: 'Remove' }).click()
    const removal = page.getByRole('alertdialog', { name: 'Remove plugin' })
    await expect(removal).toContainText('Remove “Opening line” from Pecie?')
    await expect(removal.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await removal.getByRole('button', { name: 'Remove' }).click()
    await expect(card).toHaveCount(0)
    await expect(section.locator('.template-pack-outcome')).toContainText('“Opening line” is removed.')
  } finally {
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})
