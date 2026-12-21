import { generateKeyPairSync, sign, type KeyObject } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  buildPackArchive,
  canonicalPackManifestBytes,
  publisherKeyId,
  writePackArchive,
  type TemplatePackManifest
} from '@pecie/pack-contract'
import { afterEach, describe, expect, it } from 'vitest'

import { OrganizationPolicyReader } from '../policy/organization-policy'
import { PublisherKeyStore } from './publisher-key-store'
import { TemplatePackService } from './template-pack-service'

const encoder = new TextEncoder()
const folders: string[] = []

afterEach(async () => {
  await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })))
})

type Publisher = { privateKey: KeyObject; raw: Uint8Array; publicKey: string }

function publisher(): Publisher {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const raw = new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32))
  return { privateKey, raw, publicKey: Buffer.from(raw).toString('base64') }
}

async function setup() {
  const folder = await mkdtemp(join(tmpdir(), 'pecie-signed-packs-'))
  folders.push(folder)
  const policyFile = join(folder, 'policy.json')
  const keys = new PublisherKeyStore(join(folder, 'app-data'), new OrganizationPolicyReader(policyFile))
  const setRules = (rules: Record<string, unknown>): Promise<void> =>
    writeFile(policyFile, JSON.stringify({ format: 'pecie-policy', formatVersion: 1, organization: 'Ateneo', ...rules }))
  const service = new TemplatePackService(join(folder, 'app-data'), '0.2.17', keys)
  /** Writes a pack, signed when `signer` is given; `tamper` changes the manifest after signing it. */
  const packFile = async (
    version: string,
    signer?: Publisher,
    tamper: Partial<TemplatePackManifest> = {}
  ): Promise<string> => {
    const css = encoder.encode(`/* ${version} */`)
    const { manifest } = await buildPackArchive(
      {
        format: 'pecie-template-pack',
        formatVersion: 1,
        id: 'org.example.signed',
        version,
        title: 'Signed',
        publisher: { name: 'Name in the pack' },
        license: 'MIT',
        compatibility: { pecie: '>=0.2.17' }
      },
      new Map([['styles/page.css', { kind: 'theme' as const, bytes: css }]])
    )
    const signed: TemplatePackManifest = signer
      ? {
          ...manifest,
          signature: {
            algorithm: 'ed25519',
            keyId: await publisherKeyId(signer.raw),
            value: sign(null, canonicalPackManifestBytes(manifest), signer.privateKey).toString('base64')
          }
        }
      : manifest
    const path = join(folder, `${version}-${folders.length}-${Math.random()}.pe-template`)
    await writeFile(
      path,
      await writePackArchive(
        new Map([
          ['pack.json', encoder.encode(JSON.stringify({ ...signed, ...tamper }))],
          ['styles/page.css', css]
        ])
      )
    )
    return path
  }
  return { folder, keys, service, packFile, setRules }
}

describe('signed template packs', () => {
  it('installs unsigned packs and packs signed with an unknown key, and says so', async () => {
    const { service, packFile } = await setup()
    expect((await service.installPack(await packFile('1.0.0'))).pack).toMatchObject({ signature: 'unsigned' })
    expect((await service.installPack(await packFile('1.1.0', publisher()))).pack).toMatchObject({
      version: '1.1.0',
      signature: 'unknown-key',
      publisher: 'Name in the pack'
    })
  })

  it('shows the name of the trusted key, and follows the keys as they are added and removed', async () => {
    const { keys, service, packFile } = await setup()
    const university = publisher()
    await service.installPack(await packFile('1.0.0', university))
    const { keys: added } = await keys.add('Example University', university.publicKey)
    expect((await service.listPacks()).packs[0]).toMatchObject({
      signature: 'verified',
      publisher: 'Example University'
    })
    await keys.remove(added[0].keyId)
    expect((await service.listPacks()).packs[0]).toMatchObject({
      signature: 'unknown-key',
      publisher: 'Name in the pack'
    })
  })

  it('refuses a pack changed after a trusted publisher signed it', async () => {
    const { keys, service, packFile } = await setup()
    const university = publisher()
    await keys.add('Example University', university.publicKey)
    const response = await service.installPack(await packFile('1.0.0', university, { title: 'Changed' }))
    expect(response.status).toBe('rejected')
    expect(response.issues).toEqual([
      { code: 'invalid-signature', path: '/signature', detail: 'Example University' }
    ])
    expect(response.packs).toEqual([])
  })

  it('marks an installed pack as not valid once the key shows it was changed, and keeps it out of projects', async () => {
    const { folder, keys, service, packFile } = await setup()
    const university = publisher()
    await service.installPack(await packFile('1.0.0', university, { title: 'Changed' }))
    await keys.add('Example University', university.publicKey)
    expect((await service.listPacks()).packs[0]).toMatchObject({
      signature: 'invalid',
      publisher: 'Name in the pack'
    })
    expect(await service.addToProject('org.example.signed', join(folder, 'Book.pe'))).toEqual({
      status: 'rejected',
      added: [],
      addedStyles: [],
      issues: [{ code: 'invalid-signature', path: '/signature' }]
    })
  })

  it('updates a verified pack only with packs from the same publisher, until it is removed', async () => {
    const { keys, service, packFile } = await setup()
    const university = publisher()
    const other = publisher()
    await keys.add('Example University', university.publicKey)
    await keys.add('Another publisher', other.publicKey)
    await service.installPack(await packFile('1.0.0', university))

    for (const signer of [undefined, publisher(), other]) {
      const refused = await service.installPack(await packFile('1.1.0', signer))
      expect(refused.status).toBe('rejected')
      expect(refused.issues[0]).toMatchObject({ code: 'publisher-changed', detail: 'Example University' })
      expect(refused.packs[0]).toMatchObject({ version: '1.0.0', signature: 'verified' })
    }
    expect((await service.installPack(await packFile('1.1.0', university))).status).toBe('updated')

    await service.removePack('org.example.signed')
    expect((await service.installPack(await packFile('1.2.0'))).status).toBe('installed')
  })
})

describe('rules of an organisation', () => {
  const keyFile = (name: string, { publicKey }: Publisher) => ({
    format: 'pecie-publisher-key',
    formatVersion: 1,
    name,
    algorithm: 'ed25519',
    publicKey
  })

  it('let in only packs of trusted publishers, and stop those installed before', async () => {
    const { folder, service, packFile, setRules } = await setup()
    const university = publisher()
    await service.installPack(await packFile('1.0.0'))
    await setRules({ templatePacks: 'verified', publisherKeys: [keyFile('Example University', university)] })

    expect((await service.listPacks()).packs[0]).toMatchObject({ version: '1.0.0', blockedByPolicy: true })
    const unverified = [{ code: 'policy-unverified', path: '/signature' }]
    expect(await service.addToProject('org.example.signed', join(folder, 'Book.pe'))).toMatchObject({
      status: 'rejected',
      issues: unverified
    })
    await expect(service.projectStructure({ packId: 'org.example.signed', structureId: 'any' }, 'en-US')).rejects.toThrow()
    for (const signer of [undefined, publisher()])
      expect(await service.installPack(await packFile('1.1.0', signer))).toMatchObject({ status: 'rejected', issues: unverified })

    const { pack } = await service.installPack(await packFile('1.1.0', university))
    expect(pack).toMatchObject({ signature: 'verified', publisher: 'Example University' })
    expect(pack?.blockedByPolicy).toBeUndefined()
  })

  it('set publishers nobody can remove, and can refuse all others', async () => {
    const { keys, setRules } = await setup()
    const university = publisher()
    const own = publisher()
    await keys.add('My publisher', own.publicKey)
    await keys.add('My name for it', university.publicKey)
    await setRules({ publisherKeys: [keyFile('Example University', university)] })
    const [managed, mine] = (await keys.list()).keys
    expect(managed).toMatchObject({ name: 'Example University', managed: true })
    expect(mine).toMatchObject({ name: 'My publisher' })
    expect((await keys.remove(managed.keyId)).keys[0]).toMatchObject({ name: 'Example University', managed: true })

    await setRules({ allowOtherPublishers: false, publisherKeys: [keyFile('Example University', university)] })
    expect((await keys.trustedKeys()).map((key) => key.name)).toEqual(['Example University'])
    expect((await keys.list()).keys[1]).toMatchObject({ name: 'My publisher', ignored: true })
    await expect(keys.add('Another', publisher().publicKey)).rejects.toThrow('policy-publishers')
  })
})

describe('PublisherKeyStore', () => {
  it('reads a key file without trusting it, and refuses files that are not keys', async () => {
    const { folder, keys } = await setup()
    const { publicKey } = publisher()
    const file = join(folder, 'key.json')
    const key = { format: 'pecie-publisher-key', formatVersion: 1, name: 'Ateneo', algorithm: 'ed25519', publicKey }
    await writeFile(file, JSON.stringify(key))
    expect(await keys.readKeyFile(file)).toEqual({
      status: 'ready',
      key: { name: 'Ateneo', publicKey, fingerprint: expect.stringMatching(/^([0-9A-F]{4} ){7}[0-9A-F]{4}$/) }
    })
    expect((await keys.list()).keys).toEqual([])

    for (const content of ['not json', '{}', JSON.stringify({ ...key, name: '' }), ' '.repeat(20_000)]) {
      await writeFile(file, content)
      expect(await keys.readKeyFile(file)).toEqual({ status: 'invalid' })
    }
    expect(await keys.readKeyFile(join(folder, 'missing.json'))).toEqual({ status: 'invalid' })
    await expect(keys.add('Ateneo', 'c2hvcnQ=')).rejects.toThrow()
  })

  it('keeps one entry per key and survives a damaged list', async () => {
    const { folder, keys } = await setup()
    const { publicKey } = publisher()
    await keys.add('Old name', publicKey)
    expect((await keys.add('New name', publicKey)).keys.map((key) => key.name)).toEqual(['New name'])
    const file = join(folder, 'app-data', 'publisher-keys.json')
    expect(JSON.parse(await readFile(file, 'utf8')).keys).toHaveLength(1)
    await writeFile(file, '{ damaged')
    expect((await keys.list()).keys).toEqual([])
  })
})
