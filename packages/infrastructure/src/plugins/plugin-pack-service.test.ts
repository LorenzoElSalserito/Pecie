import { generateKeyPairSync, sign } from 'node:crypto'
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import {
  PLUGIN_HOOKS,
  PLUGIN_PERMISSIONS,
  buildPackArchive,
  canonicalPackManifestBytes,
  publisherKeyId,
  writePackArchive,
  type PluginPackHook,
  type PluginPackManifest,
  type PluginPackPermission
} from '@pecie/pack-contract'
import { validatePluginManifest, type PluginHook, type PluginPermission } from '@pecie/schemas'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { OrganizationPolicyReader } from '../policy/organization-policy'
import { PublisherKeyStore } from '../template-packs/publisher-key-store'
import { PluginPackService } from './plugin-pack-service'
import { PluginService } from './plugin-service'

const ID = 'org.example.word-goal'
const encoder = new TextEncoder()
const publisher = generateKeyPairSync('ed25519')
const stranger = generateKeyPairSync('ed25519')
const rawKey = (keys: typeof publisher): Uint8Array =>
  new Uint8Array(keys.publicKey.export({ format: 'der', type: 'spki' }).subarray(-32))

describe('PluginPackService', () => {
  let home: string
  let keys: PublisherKeyStore
  let packs: PluginPackService
  let plugins: PluginService

  beforeEach(async () => {
    home = await mkdtemp(path.join(tmpdir(), 'pecie-plugin-packs-'))
    keys = new PublisherKeyStore(home, new OrganizationPolicyReader(path.join(home, 'policy.json')))
    packs = new PluginPackService(home, '0.2.19', keys)
    plugins = new PluginService(home, {}, packs)
  })
  afterEach(() => rm(home, { recursive: true, force: true }))

  async function writePack(
    version: string,
    options: { signedBy?: typeof publisher; pecie?: string; source?: string; after?: Partial<PluginPackManifest> } = {}
  ): Promise<string> {
    const source = encoder.encode(options.source ?? `module.exports.hooks = { onProjectOpen: () => ({ version: '${version}' }) }`)
    const { manifest } = await buildPackArchive<PluginPackManifest>(
      {
        format: 'pecie-plugin-pack',
        formatVersion: 1,
        id: ID,
        version,
        title: 'Word goal',
        publisher: { name: 'Name in the pack' },
        license: 'MIT',
        compatibility: { pecie: options.pecie ?? '>=0.2.19' },
        plugin: { entryPoint: 'code/index.js', permissions: ['project.read'], hooks: ['onProjectOpen'] }
      },
      new Map([['code/index.js', { kind: 'plugin-code', bytes: source }]])
    )
    const signature = options.signedBy && {
      algorithm: 'ed25519' as const,
      keyId: await publisherKeyId(rawKey(options.signedBy)),
      value: sign(null, canonicalPackManifestBytes(manifest), options.signedBy.privateKey).toString('base64')
    }
    const file = path.join(home, `${version}-${Math.random()}.pe-plugin`)
    const written = { ...manifest, ...(signature ? { signature } : {}), ...options.after }
    await writeFile(
      file,
      await writePackArchive(new Map([['pack.json', encoder.encode(JSON.stringify(written))], ['code/index.js', source]]))
    )
    return file
  }

  async function install(file: string) {
    const inspected = await packs.inspect(file)
    if (!inspected.candidate) return inspected
    return packs.install(file, inspected.candidate.archiveHash)
  }
  const run = () => plugins.runHookPipeline({ hook: 'onProjectOpen', payload: {} })
  const installed = async () => (await plugins.listInstalledPlugins()).plugins[0]
  const trustPublisher = () => keys.add('Example University', Buffer.from(rawKey(publisher)).toString('base64'))

  it('knows the same permissions and hooks as the pack format', () => {
    // Both lists are fixed at compile time; the values are checked by the validator Pecie runs plugins by.
    const permissions: readonly PluginPermission[] = PLUGIN_PERMISSIONS
    const hooks: readonly PluginHook[] = PLUGIN_HOOKS
    const back: [PluginPackPermission, PluginPackHook] = ['project.read' as PluginPermission, 'onProjectOpen' as PluginHook]
    expect(back).toHaveLength(2)
    expect(() =>
      validatePluginManifest({ id: 'a', schemaVersion: 1, label: 'a', version: '1', entryPoint: 'a.js', permissions, hooks })
    ).not.toThrow()
  })

  it('describes a pack without installing it, then installs exactly that file and runs it', async () => {
    const file = await writePack('1.0.0')
    const inspected = await packs.inspect(file)
    expect(inspected).toMatchObject({
      status: 'ready',
      candidate: { signature: 'unsigned', publisher: 'Name in the pack', plugin: { id: ID, permissions: ['project.read'], hooks: ['onProjectOpen'] } }
    })
    expect(await installed()).toBeUndefined()

    await writeFile(file, await readFile(await writePack('1.0.1')))
    expect(await packs.install(file, inspected.candidate!.archiveHash)).toMatchObject({ status: 'rejected', issues: [{ code: 'file-changed' }] })
    expect(await installed()).toBeUndefined()

    expect(await install(file)).toMatchObject({ status: 'installed' })
    expect(await installed()).toMatchObject({ enabled: true, manifest: { label: 'Word goal' }, pack: { signature: 'unsigned', license: 'MIT' } })
    expect((await run()).results).toMatchObject([{ pluginId: ID, result: { version: '1.0.1' } }])
    expect(await install(file)).toMatchObject({ status: 'unchanged' })
  })

  it('keeps the replaced version, goes back to it and removes everything', async () => {
    await install(await writePack('1.0.0'))
    await plugins.setPluginEnabled(ID, false)
    expect(await install(await writePack('1.1.0'))).toMatchObject({ status: 'updated' })
    expect(await installed()).toMatchObject({ enabled: false, manifest: { version: '1.1.0' }, pack: { previousVersion: '1.0.0' } })
    expect((await plugins.restorePreviousPlugin(ID)).plugins[0]).toMatchObject({ manifest: { version: '1.0.0' }, pack: { previousVersion: '1.1.0' } })

    expect((await plugins.removePlugin(ID)).plugins).toEqual([])
    await expect(access(path.join(home, 'plugin-packs', ID))).rejects.toThrow()
    // Installed again it starts afresh: the old choice to keep it off went away with it.
    await install(await writePack('1.0.0'))
    expect(await installed()).toMatchObject({ enabled: true })
    expect((await installed())?.pack?.previousVersion).toBeUndefined()
  })

  it('does not run a plugin altered after it was installed, and repairs it from its file', async () => {
    const file = await writePack('1.0.0')
    await install(file)
    const folder = path.join(home, 'plugins', ID)
    for (const [name, change] of [
      ['code/index.js', 'module.exports.hooks = { onProjectOpen: () => ({ version: "changed" }) }'],
      ['plugin.json', JSON.stringify({ ...(await installed())!.manifest, permissions: ['project.write'] })],
      ['pack.json', '{}']
    ] as const) {
      await writeFile(path.join(folder, name), change)
      expect(await installed(), name).toMatchObject({ pack: { blocked: 'changed' } })
      const { results, diagnostics } = await run()
      expect(results, name).toEqual([])
      expect(diagnostics, name).toHaveLength(1)
      expect(await install(file), name).toMatchObject({ status: 'installed' })
      expect((await run()).results, name).toHaveLength(1)
      expect((await installed())?.pack?.previousVersion, name).toBeUndefined()
    }
  })

  it('does not run a plugin made for another version of Pecie, nor installs one', async () => {
    expect(await packs.inspect(await writePack('1.0.0', { pecie: '>=9.0.0' }))).toMatchObject({ status: 'incompatible' })
    await install(await writePack('1.0.0', { pecie: '>=0.2.19 <0.3.0' }))
    const later = new PluginService(home, {}, new PluginPackService(home, '0.3.0', keys))
    expect((await later.listInstalledPlugins()).plugins[0]).toMatchObject({ pack: { blocked: 'incompatible' } })
    expect((await later.runHookPipeline({ hook: 'onProjectOpen', payload: {} })).results).toEqual([])
  })

  it('lets only the same trusted publisher update a verified plugin', async () => {
    await trustPublisher()
    await install(await writePack('1.0.0', { signedBy: publisher }))
    expect(await installed()).toMatchObject({ pack: { signature: 'verified', publisher: 'Example University' } })
    for (const signedBy of [undefined, stranger])
      expect(await install(await writePack('1.1.0', { signedBy }))).toMatchObject({ status: 'rejected', issues: [{ code: 'publisher-changed' }] })
    const more = { plugin: { entryPoint: 'code/index.js', permissions: ['project.write' as const], hooks: ['onProjectOpen' as const] } }
    expect(await install(await writePack('1.1.0', { signedBy: publisher, after: more }))).toMatchObject({
      status: 'rejected',
      issues: [{ code: 'invalid-signature' }]
    })
    expect(await install(await writePack('1.1.0', { signedBy: publisher }))).toMatchObject({ status: 'updated' })
  })

  it('runs only what the rules of the organisation allow', async () => {
    const setRules = (rules: Record<string, unknown>): Promise<void> =>
      writeFile(
        path.join(home, 'policy.json'),
        JSON.stringify({ format: 'pecie-policy', formatVersion: 1, organization: 'Ateneo', ...rules })
      )
    await trustPublisher()
    await install(await writePack('1.0.0', { signedBy: publisher }))
    await writeHandMade('by-hand')
    const ran = async () => (await run()).results.map((result) => result.pluginId).sort()
    expect(await ran()).toEqual(['by-hand', ID])

    await setRules({ plugins: 'verified' })
    expect(await ran()).toEqual([ID])
    expect((await run()).diagnostics).toMatchObject([{ pluginId: 'by-hand', severity: 'error' }])
    const list = (await plugins.listInstalledPlugins()).plugins
    expect(list.find((plugin) => plugin.manifest.id === 'by-hand')).toMatchObject({ blockedByPolicy: true })
    expect(await packs.inspect(await writePack('1.1.0'))).toMatchObject({ status: 'rejected', issues: [{ code: 'policy-unverified' }] })

    await setRules({ plugins: 'none' })
    expect(await ran()).toEqual([])
    expect(await packs.inspect(await writePack('1.1.0', { signedBy: publisher }))).toMatchObject({
      status: 'rejected',
      issues: [{ code: 'policy-plugins' }]
    })
  })

  async function writeHandMade(id: string): Promise<void> {
    const folder = path.join(home, 'plugins', id)
    await mkdir(folder, { recursive: true })
    await writeFile(
      path.join(folder, 'plugin.json'),
      JSON.stringify({ id, schemaVersion: 1, label: 'By hand', version: '1.0.0', entryPoint: 'index.js', permissions: [], hooks: ['onProjectOpen'] })
    )
    await writeFile(path.join(folder, 'index.js'), 'module.exports.hooks = { onProjectOpen: () => ({ hand: true }) }')
  }

  it('leaves plugins added by hand alone', async () => {
    await writeHandMade(ID)
    expect(await install(await writePack('1.0.0'))).toMatchObject({ status: 'rejected', issues: [{ code: 'plugin-exists' }] })
    expect((await plugins.removePlugin(ID)).plugins).toHaveLength(1)
    expect((await installed())?.pack).toBeUndefined()
    expect((await run()).results).toMatchObject([{ result: { hand: true } }])
  })
})
