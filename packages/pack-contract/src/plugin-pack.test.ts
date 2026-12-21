import { generateKeyPairSync, sign } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import {
  buildPackArchive,
  canonicalPackManifestBytes,
  inspectPackArchive,
  inspectPluginPackArchive,
  publisherKeyId,
  validatePluginPackManifest,
  verifyPackSignature,
  writePackArchive,
  type PluginPackManifest
} from './index'

const encoder = new TextEncoder()
const base: Omit<PluginPackManifest, 'assets'> = {
  format: 'pecie-plugin-pack',
  formatVersion: 1,
  id: 'org.example.word-goal',
  version: '1.0.0',
  title: 'Word goal',
  publisher: { name: 'Example' },
  license: 'MIT',
  compatibility: { pecie: '>=0.2.19' },
  plugin: { entryPoint: 'index.js', permissions: ['project.read'], hooks: ['onDocumentSave'] }
}
const code = { kind: 'plugin-code' as const, bytes: encoder.encode('module.exports.hooks = {}') }
const build = (manifest = base, extra: [string, { kind: 'plugin-code' | 'documentation'; bytes: Uint8Array }][] = []) =>
  buildPackArchive<PluginPackManifest>(manifest, new Map([['index.js', code], ...extra]))
const codes = (value: unknown) => validatePluginPackManifest(value).map(({ code: issue, path }) => `${issue} ${path}`)

describe('plugin packs', () => {
  it('reads back a pack with its code and documents', async () => {
    const { archive, manifest } = await build(base, [['LICENSE', { kind: 'documentation', bytes: encoder.encode('MIT') }]])
    const inspection = await inspectPluginPackArchive(archive, '0.2.19')
    expect(inspection).toMatchObject({ ok: true, compatible: true, manifest })
    expect(inspection.ok && [...inspection.files.keys()].sort()).toEqual(['LICENSE', 'index.js', 'pack.json'])
  })

  it('never takes one kind of pack for the other', async () => {
    const inspection = await inspectPackArchive((await build()).archive)
    expect(inspection.ok === false && inspection.issues.map((issue) => issue.code)).toContain('wrong-format')
    expect(codes({ ...base, format: 'pecie-template-pack', assets: [] })).toContain('wrong-format /format')
  })

  it('refuses unknown or repeated permissions and hooks, and a plugin that never runs', async () => {
    const { manifest } = await build()
    const withPlugin = (plugin: object) => codes({ ...manifest, plugin: { ...manifest.plugin, ...plugin } })
    expect(codes(manifest)).toEqual([])
    expect(withPlugin({ permissions: ['disk.write'] })).toEqual(['unknown-value /plugin/permissions/0'])
    expect(withPlugin({ permissions: ['project.read', 'project.read'] })).toEqual(['duplicate-id /plugin/permissions/1'])
    expect(withPlugin({ hooks: ['onQuit', 1] })).toEqual(['unknown-value /plugin/hooks/0', 'wrong-type /plugin/hooks/1'])
    expect(withPlugin({ hooks: [] })).toEqual(['missing-field /plugin/hooks/0'])
    expect(codes({ ...manifest, plugin: undefined })).toEqual(['missing-field /plugin'])
  })

  it('runs exactly the one code file it declares', async () => {
    const { manifest } = await build()
    expect(codes({ ...manifest, plugin: { ...manifest.plugin, entryPoint: 'other.js' } })).toEqual([
      'unknown-reference /plugin/entryPoint',
      'unknown-reference /plugin/entryPoint'
    ])
    const spare = await build(base, [['spare.js', code]])
    expect(codes(spare.manifest)).toEqual(['unknown-reference /plugin/entryPoint'])
    const readme = await build({ ...base, plugin: { ...base.plugin, entryPoint: 'README' } }, [['README', { kind: 'documentation', bytes: code.bytes }]])
    expect(codes(readme.manifest)).toContain('unknown-reference /plugin/entryPoint')
  })

  it('covers permissions and code with the signature', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519')
    const rawKey = new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32))
    const { manifest } = await build()
    const signed: PluginPackManifest = {
      ...manifest,
      signature: {
        algorithm: 'ed25519',
        keyId: await publisherKeyId(rawKey),
        value: sign(null, canonicalPackManifestBytes(manifest), privateKey).toString('base64')
      }
    }
    expect(codes(signed)).toEqual([])
    expect(await verifyPackSignature(signed, rawKey)).toBe('verified')
    const more = { ...signed, plugin: { ...signed.plugin, permissions: ['project.write' as const] } }
    expect(await verifyPackSignature(more, rawKey)).toBe('invalid')

    const changed = await writePackArchive(
      new Map([['pack.json', encoder.encode(JSON.stringify(signed))], ['index.js', encoder.encode('module.exports.hooks = 1!')]])
    )
    const inspection = await inspectPluginPackArchive(changed)
    expect(inspection.ok === false && inspection.issues[0]?.code).toBe('hash-mismatch')
  })
})
