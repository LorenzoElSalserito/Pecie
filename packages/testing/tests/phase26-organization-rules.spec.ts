import { generateKeyPairSync, sign } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import {
  buildPackArchive,
  canonicalPackManifestBytes,
  publisherKeyId,
  writePackArchive,
  type TemplatePackManifest
} from '../../pack-contract/src/index'
import { launchPecie, stubOpenDialog } from './support/pecie-app'

const SHOTS = process.env.PECIE_SHOTS

test('the rules of an organisation decide which packs, plugins and publishers are used', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-rules-'))
  const policyFile = path.join(folder, 'policy.json')
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const rawKey = new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32))
  const json = (value: unknown): Uint8Array => new TextEncoder().encode(JSON.stringify(value))

  async function writePack(name: string, signed: boolean): Promise<string> {
    const starter = json({
      format: 'pecie-binder-starter',
      formatVersion: 1,
      id: 'plan',
      language: 'en-US',
      name: `${name} plan`,
      documentKind: 'manual',
      nodes: [{ type: 'document', title: 'Start' }]
    })
    const { manifest } = await buildPackArchive<TemplatePackManifest>(
      {
        format: 'pecie-template-pack',
        formatVersion: 1,
        id: `org.example.${name.toLowerCase()}`,
        version: '1.0.0',
        title: name,
        publisher: { name: 'Name in the pack' },
        license: 'MIT',
        compatibility: { pecie: '>=0.2.0 <1.0.0' }
      },
      new Map([['structures/plan.json', { kind: 'binder-starter', bytes: starter }]])
    )
    const value = sign(null, canonicalPackManifestBytes(manifest), privateKey).toString('base64')
    const written = signed
      ? { ...manifest, signature: { algorithm: 'ed25519', keyId: await publisherKeyId(rawKey), value } }
      : manifest
    const file = path.join(folder, `${name}.pe-template`)
    await writeFile(file, await writePackArchive(new Map([['pack.json', json(written)], ['structures/plan.json', starter]])))
    return file
  }

  process.env.PECIE_POLICY_FILE = policyFile
  const session = await launchPecie()
  const { page } = session
  try {
    const plugin = path.join(session.home, '.pecie', 'plugins', 'by-hand')
    await mkdir(plugin, { recursive: true })
    await writeFile(path.join(plugin, 'index.js'), 'module.exports.hooks = {}')
    await writeFile(
      path.join(plugin, 'plugin.json'),
      json({ id: 'by-hand', schemaVersion: 1, label: 'By hand', version: '1.0.0', entryPoint: 'index.js', permissions: [], hooks: [] })
    )
    const settings = page.getByRole('dialog', { name: 'Settings' })
    const packs = settings.locator('#settings-section-template-packs')
    const plugins = settings.locator('#settings-section-plugins')
    const openSettings = () => page.getByRole('button', { name: 'Settings' }).first().click()
    const install = async (file: string): Promise<void> => {
      await stubOpenDialog(session, [file])
      await packs.getByRole('button', { name: 'Install a pack…' }).click()
    }

    // Without rules nothing changes.
    await openSettings()
    await expect(plugins.getByRole('button', { name: 'Disable plugin' })).toBeVisible()
    await expect(settings.locator('.policy-notice')).toHaveCount(0)
    await install(await writePack('Unsigned', false))
    await expect(packs.locator('.template-pack-outcome')).toContainText('is installed')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('radio', { name: /^Unsigned plan/ })).toBeVisible()

    // The rules count as soon as they are written.
    await writeFile(
      policyFile,
      json({
        format: 'pecie-policy',
        formatVersion: 1,
        organization: 'Example University',
        templatePacks: 'verified',
        plugins: 'verified',
        allowOtherPublishers: false,
        publisherKeys: [
          {
            format: 'pecie-publisher-key',
            formatVersion: 1,
            name: 'University Press',
            algorithm: 'ed25519',
            publicKey: Buffer.from(rawKey).toString('base64')
          }
        ]
      })
    )
    await openSettings()
    await expect(packs.locator('.policy-notice')).toContainText('Rules set by Example University for this computer.')
    await expect(packs.locator('.policy-notice')).toContainText('Only packs from trusted publishers can be used.')
    await expect(packs).toContainText('Not allowed by your organization')
    await expect(packs).toContainText('University Press')
    await expect(packs).toContainText('Chosen by your organization')
    await expect(packs.getByRole('button', { name: 'Add a key…' })).toHaveCount(0)
    await expect(plugins).toContainText('Not allowed by your organization')
    await expect(plugins.getByRole('button', { name: 'Disable plugin' })).toHaveCount(0)
    await install(await writePack('Other', false))
    await expect(packs.locator('.template-pack-outcome[role="alert"]')).toContainText('signed by a trusted publisher')
    await install(await writePack('Signed', true))
    await expect(packs).toContainText('By University Press')
    if (SHOTS) {
      for (const theme of ['light', 'dark']) {
        await page.evaluate((value) => document.documentElement.setAttribute('data-theme', value), theme)
        await packs.locator('.policy-notice').scrollIntoViewIfNeeded()
        await page.screenshot({ path: path.join(SHOTS, `packs-${theme}.png`) })
        await plugins.locator('.policy-notice').scrollIntoViewIfNeeded()
        await page.screenshot({ path: path.join(SHOTS, `plugins-${theme}.png`) })
      }
    }
    await page.keyboard.press('Escape')
    await expect(page.getByRole('radio', { name: /^Signed plan/ })).toBeVisible()
    await expect(page.getByRole('radio', { name: /^Unsigned plan/ })).toHaveCount(0)

    // A mistake in the file does not switch the rules off.
    await writeFile(policyFile, '{ "format": "pecie-policy", ')
    await openSettings()
    await expect(plugins.locator('.policy-notice')).toContainText('The rules of this computer cannot be read.')
    await expect(plugins.locator('.policy-notice')).toContainText('Plugins are not allowed.')
    await expect(plugins.getByRole('button', { name: 'Install a plugin…' })).toHaveCount(0)
  } finally {
    delete process.env.PECIE_POLICY_FILE
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})
