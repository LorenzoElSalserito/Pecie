import { generateKeyPairSync, sign } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import {
  buildPackArchive,
  canonicalPackManifestBytes,
  publisherKeyFingerprint,
  publisherKeyId,
  writePackArchive,
  type TemplatePackManifest
} from '../../pack-contract/src/index'
import { launchPecie, stubOpenDialog } from './support/pecie-app'

test('trusts a publisher key, verifies its packs and refuses the ones that are not its own', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-signed-'))
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const rawKey = new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32))
  const keyId = await publisherKeyId(rawKey)
  const encoder = new TextEncoder()

  async function writePack(
    version: string,
    options: { signed: boolean; changes?: Partial<TemplatePackManifest> }
  ): Promise<string> {
    const css = encoder.encode(`/* ${version} */`)
    const { manifest } = await buildPackArchive(
      {
        format: 'pecie-template-pack',
        formatVersion: 1,
        id: 'org.example.signed',
        version,
        title: 'Faculty papers',
        publisher: { name: 'Name in the pack' },
        license: 'MIT',
        compatibility: { pecie: '>=0.2.0 <1.0.0' }
      },
      new Map([['styles/page.css', { kind: 'theme' as const, bytes: css }]])
    )
    const value = sign(null, canonicalPackManifestBytes(manifest), privateKey).toString('base64')
    const written = {
      ...manifest,
      ...(options.signed ? { signature: { algorithm: 'ed25519', keyId, value } } : {}),
      ...options.changes
    }
    const file = path.join(folder, `${version}-${options.signed}-${Boolean(options.changes)}.pe-template`)
    await writeFile(
      file,
      await writePackArchive(
        new Map([
          ['pack.json', encoder.encode(JSON.stringify(written))],
          ['styles/page.css', css]
        ])
      )
    )
    return file
  }

  const keyFile = path.join(folder, 'university.json')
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
    await page.getByRole('button', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await settings.getByRole('button', { name: 'Template packs' }).first().click()
    const section = settings.locator('#settings-section-template-packs')
    const card = section.locator('[data-pack-id="org.example.signed"]')
    const install = async (file: string): Promise<void> => {
      await stubOpenDialog(session, [file])
      await section.getByRole('button', { name: 'Install a pack…' }).click()
    }

    // Without the key the pack installs, but nothing vouches for the name it gives itself.
    await install(await writePack('1.0.0', { signed: true }))
    await expect(card).toContainText('By Name in the pack')
    await expect(card).toContainText('Signed with a key you have not added')

    // The key counts only after its code has been shown and accepted.
    await stubOpenDialog(session, [keyFile])
    await section.getByRole('button', { name: 'Add a key…' }).click()
    const confirm = page.getByRole('alertdialog', { name: 'Trust this publisher?' })
    await expect(confirm).toContainText('Example University')
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await expect(confirm).toContainText(publisherKeyFingerprint(keyId))
    await expect(card).toContainText('Signed with a key you have not added')
    await confirm.getByRole('button', { name: 'Trust this publisher' }).click()
    await expect(section.getByText('“Example University” is now a trusted publisher.')).toBeVisible()
    await expect(card).toContainText('By Example University')
    await expect(card).toContainText('Verified: signed by a publisher you trust')

    await install(await writePack('1.1.0', { signed: true, changes: { title: 'Changed papers' } }))
    await expect(section.getByRole('alert')).toContainText('the pack was changed after its publisher signed it')
    await install(await writePack('1.1.0', { signed: false }))
    await expect(section.getByRole('alert')).toContainText('remove the installed pack first')
    await expect(card).toContainText('Version 1.0.0')
    await install(await writePack('1.1.0', { signed: true }))
    await expect(card).toContainText('Version 1.1.0')

    await section.getByRole('button', { name: 'Remove the key of Example University' }).click()
    await page
      .getByRole('alertdialog', { name: 'Remove trusted publisher' })
      .getByRole('button', { name: 'Remove' })
      .click()
    await expect(section.getByText('No publisher keys added yet.')).toBeVisible()
    await expect(card).toContainText('Signed with a key you have not added')
  } finally {
    await session.close()
    await rm(folder, { recursive: true, force: true })
  }
})
