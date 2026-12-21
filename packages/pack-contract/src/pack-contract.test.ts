import { describe, expect, it } from 'vitest'

import {
  buildPackArchive,
  canonicalPackManifestBytes,
  inspectPackArchive,
  isPackCompatible,
  isSafePackPath,
  isValidPackManifest,
  parseRange,
  readPackArchive,
  satisfies,
  sha256Hex,
  validatePackManifest,
  verifyPackFiles,
  writePackArchive,
  type PackFileSource,
  type PackIssue,
  type TemplatePackManifest
} from './index'

const encoder = new TextEncoder()
const STYLE = encoder.encode('body { font-family: Lora; }')
const FONT = encoder.encode('not really a font, but bytes')

async function validPack(): Promise<TemplatePackManifest> {
  return {
    format: 'pecie-template-pack',
    formatVersion: 1,
    id: 'org.example.thesis',
    version: '1.2.0',
    title: 'Thesis',
    description: 'A thesis layout.',
    publisher: { name: 'Example' },
    license: 'LicenseRef-Example',
    compatibility: { pecie: '>=0.2.15 <0.4.0' },
    assets: [
      {
        path: 'styles/thesis.css',
        kind: 'html-template',
        sha256: await sha256Hex(STYLE),
        size: STYLE.byteLength
      },
      { path: 'fonts/Lora.ttf', kind: 'font', sha256: await sha256Hex(FONT), size: FONT.byteLength }
    ],
    fonts: [{ family: 'Lora', path: 'fonts/Lora.ttf', license: 'OFL-1.1', embeddingAllowed: true }],
    bindings: [{ id: 'title', source: 'project.title', fallback: 'Untitled' }],
    pageMasters: [
      {
        id: 'cover',
        role: 'cover',
        size: { width: 210, height: 297 },
        margins: { top: 20, right: 20, bottom: 20, left: 20 },
        zones: [
          {
            id: 'heading',
            layout: 'stack',
            frame: { x: 20, y: 40, width: 170, height: 60 },
            blocks: [{ id: 'title', kind: 'text', binding: 'title' }]
          }
        ]
      }
    ],
    rules: [{ id: 'first-page', pageMaster: 'cover', when: [{ kind: 'first' }] }]
  }
}

function memorySource(files: Record<string, Uint8Array>, listable = true): PackFileSource {
  return {
    read: async (path) => files[path],
    ...(listable ? { list: async () => Object.keys(files) } : {})
  }
}

const codes = (issues: { code: string; path: string }[]): string[] =>
  issues.map((issue) => `${issue.code} ${issue.path}`)

describe('pack manifest', () => {
  it('accepts a complete, consistent manifest', async () => {
    const pack = await validPack()
    expect(validatePackManifest(pack)).toEqual([])
    expect(isValidPackManifest(pack)).toBe(true)
  })

  it('reports what is missing or of the wrong kind, with where it is', () => {
    expect(codes(validatePackManifest(null))).toEqual(['not-an-object '])
    expect(
      codes(validatePackManifest({ format: 'pecie-project', formatVersion: 2, assets: 'none' }))
    ).toEqual([
      'wrong-format /format',
      'unsupported-format-version /formatVersion',
      'missing-field /id',
      'missing-field /version',
      'missing-field /title',
      'missing-field /publisher',
      'missing-field /license',
      'missing-field /compatibility',
      'wrong-type /assets'
    ])
  })

  it('rejects bad ids, versions, ranges, licences and hashes', async () => {
    const pack = await validPack()
    Object.assign(pack, {
      id: 'Thesis',
      version: '1.2',
      license: 'MIT License',
      compatibility: { pecie: '~0.2' }
    })
    pack.assets[0].sha256 = 'ABC'
    expect(codes(validatePackManifest(pack))).toEqual([
      'invalid-id /id',
      'invalid-version /version',
      'invalid-license /license',
      'invalid-range /compatibility/pecie',
      'invalid-hash /assets/0/sha256'
    ])
  })

  it('checks how blocks look before they reach a stylesheet', async () => {
    const pack = await validPack()
    const [zone] = pack.pageMasters![0].zones
    const [block] = zone.blocks
    zone.columns = 3
    block.frame = { x: 0, y: 2, width: 40, height: 8 }
    block.style = {
      fontFamily: 'Source Serif 4',
      fontSize: 12,
      fontWeight: 600,
      italic: true,
      lineHeight: 1.2,
      align: 'center',
      color: '#A34a24',
      borderWidth: 0,
      fit: 'cover'
    }
    pack.fonts![0].weight = 700
    expect(validatePackManifest(pack)).toEqual([])

    zone.columns = 1.5
    block.frame = { x: -1, y: 0, width: 40, height: 8 }
    Object.assign(block.style, {
      fontFamily: "Lora'; color: red",
      fontSize: 0,
      color: 'url(http://example.org)',
      align: 'middle',
      italic: 'yes'
    })
    pack.fonts![0].weight = 1000
    const path = '/pageMasters/0/zones/0/blocks/0'
    expect(codes(validatePackManifest(pack)).sort()).toEqual([
      'negative-size ' + path + '/frame',
      'unknown-value /fonts/0/weight',
      'unknown-value ' + path + '/style/align',
      'unknown-value ' + path + '/style/color',
      'unknown-value ' + path + '/style/fontFamily',
      'unknown-value ' + path + '/style/fontSize',
      'wrong-type ' + path + '/style/italic',
      'wrong-type /pageMasters/0/zones/0/columns'
    ])
  })

  it('keeps every file inside the pack', async () => {
    for (const path of ['../secret', '/etc/passwd', 'a/./b', 'a//b', 'C:/x', 'a\\b', '']) {
      expect(isSafePackPath(path), path).toBe(false)
    }
    expect(isSafePackPath('fonts/Lora.ttf')).toBe(true)
    const pack = await validPack()
    pack.assets.push(
      { ...pack.assets[0] },
      { ...pack.assets[0], path: '../outside.css' },
      { ...pack.assets[0], path: 'pack.json' }
    )
    expect(codes(validatePackManifest(pack))).toEqual([
      'duplicate-path /assets/2/path',
      'unsafe-path /assets/3/path',
      'unsafe-path /assets/4/path'
    ])
  })

  it('checks references between fonts, bindings, page masters and rules', async () => {
    const pack = await validPack()
    pack.fonts = [
      { family: 'Lora', path: 'styles/thesis.css', license: 'OFL-1.1', embeddingAllowed: true }
    ]
    pack.pageMasters![0].zones[0].blocks.push(
      { id: 'logo', kind: 'logo', assetPath: 'images/logo.png' },
      { id: 'subtitle', kind: 'text', binding: 'subtitle' },
      { id: 'title', kind: 'text' }
    )
    pack.rules!.push({
      id: 'odd',
      pageMaster: 'body',
      when: [{ kind: 'field-exists', value: 'project.secret' as never }]
    })
    expect(codes(validatePackManifest(pack))).toEqual([
      'font-not-a-font-asset /fonts/0/path',
      'unknown-reference /pageMasters/0/zones/0/blocks/1/assetPath',
      'unknown-reference /pageMasters/0/zones/0/blocks/2/binding',
      'duplicate-id /pageMasters/0/zones/0/blocks/3/id',
      'unknown-reference /rules/1/pageMaster',
      'unknown-value /rules/1/when/0/value'
    ])
  })

  it('keeps zones on the page and sizes positive', async () => {
    const pack = await validPack()
    pack.pageMasters![0].zones[0].frame = { x: 100, y: 40, width: 170, height: 60 }
    pack.pageMasters![0].zones.push({
      id: 'empty',
      layout: 'grid',
      frame: { x: 0, y: 0, width: 0, height: 10 },
      blocks: []
    })
    pack.pageMasters![0].margins.left = -1
    expect(codes(validatePackManifest(pack))).toEqual([
      'negative-size /pageMasters/0/margins/left',
      'out-of-page /pageMasters/0/zones/0/frame',
      'negative-size /pageMasters/0/zones/1/frame'
    ])
  })
})

describe('pack files', () => {
  it('passes when every asset matches its size and hash', async () => {
    const pack = await validPack()
    const files = {
      'pack.json': encoder.encode('{}'),
      'styles/thesis.css': STYLE,
      'fonts/Lora.ttf': FONT
    }
    expect(await verifyPackFiles(pack, memorySource(files))).toEqual([])
  })

  it('reports missing, changed and undeclared files', async () => {
    const pack = await validPack()
    const changed = encoder.encode('body { font-family: Lorb; }')
    const files = {
      'pack.json': encoder.encode('{}'),
      'styles/thesis.css': changed,
      'extra.txt': encoder.encode('x')
    }
    expect(codes(await verifyPackFiles(pack, memorySource(files)))).toEqual([
      'hash-mismatch styles/thesis.css',
      'missing-file fonts/Lora.ttf',
      'undeclared-file extra.txt'
    ])
    pack.assets[0].size = 1
    expect(codes(await verifyPackFiles(pack, memorySource(files, false)))).toEqual([
      'size-mismatch styles/thesis.css',
      'missing-file fonts/Lora.ttf'
    ])
  })
})

describe('versions and signing', () => {
  it('matches Pecie versions against the declared range', async () => {
    const pack = await validPack()
    expect(isPackCompatible(pack, '0.2.15')).toBe(true)
    expect(isPackCompatible(pack, '0.3.9')).toBe(true)
    expect(isPackCompatible(pack, '0.2.14')).toBe(false)
    expect(isPackCompatible(pack, '0.4.0')).toBe(false)
    expect(satisfies('1.0.0', '1.0.0')).toBe(true)
    expect(satisfies('1.0.0', '>1.0.0')).toBe(false)
    expect(satisfies('1.0', '>=1.0.0')).toBe(false)
    expect(parseRange('')).toBeNull()
  })

  it('signs the same bytes whatever the key order or formatting, and never the signature itself', async () => {
    const pack = await validPack()
    const reordered = JSON.parse(
      JSON.stringify(Object.fromEntries(Object.entries(pack).reverse()))
    ) as TemplatePackManifest
    const signed = {
      ...pack,
      signature: { algorithm: 'ed25519' as const, keyId: 'k1', value: 'c2ln' }
    }
    const bytes = canonicalPackManifestBytes(pack)
    expect(canonicalPackManifestBytes(reordered)).toEqual(bytes)
    expect(canonicalPackManifestBytes(signed)).toEqual(bytes)
    expect(new TextDecoder().decode(bytes).startsWith('{"assets":[{"kind":"html-template"')).toBe(
      true
    )
  })
})

describe('pack files on disk', () => {
  const files = new Map([
    ['pack.json', encoder.encode('{"id":"x"}')],
    ['fonts/Lora.ttf', FONT],
    [`deep/${'folder/'.repeat(20)}style.css`, STYLE]
  ])

  it('writes and reads back the same files, byte for byte, whatever the order they were given in', async () => {
    const archive = await writePackArchive(files)
    const again = await writePackArchive(new Map([...files].reverse()))
    expect(again).toEqual(archive)
    const read = await readPackArchive(archive)
    expect(read.ok && [...read.files.keys()].sort()).toEqual([...files.keys()].sort())
    expect(read.ok && read.files.get(`deep/${'folder/'.repeat(20)}style.css`)).toEqual(STYLE)
  })

  it('refuses archives with links, unsafe paths, repeated files or no archive at all', async () => {
    const valid = await writePackArchive(new Map([['a.txt', STYLE]]))
    const tar = new Uint8Array(
      await new Response(
        new Blob([new Uint8Array(valid)]).stream().pipeThrough(new DecompressionStream('gzip'))
      ).arrayBuffer()
    )
    const rewrite = async (edit: (tar: Uint8Array) => void): Promise<Uint8Array> => {
      const copy = tar.slice()
      edit(copy)
      copy.fill(32, 148, 156)
      const sum = copy.subarray(0, 512).reduce((total, byte) => total + byte, 0)
      copy.set(encoder.encode(`${sum.toString(8).padStart(6, '0')}\0 `), 148)
      return new Uint8Array(
        await new Response(
          new Blob([new Uint8Array(copy)]).stream().pipeThrough(new CompressionStream('gzip'))
        ).arrayBuffer()
      )
    }
    const link = await rewrite((copy) => (copy[156] = '2'.charCodeAt(0)))
    const escape = await rewrite((copy) => copy.set(encoder.encode('../a.txt\0'), 0))
    expect(codes(((await readPackArchive(link)) as { issues: PackIssue[] }).issues)).toEqual([
      'not-a-regular-file a.txt'
    ])
    expect(codes(((await readPackArchive(escape)) as { issues: PackIssue[] }).issues)).toEqual([
      'unsafe-path ../a.txt'
    ])
    expect(
      codes(((await readPackArchive(encoder.encode('plain text'))) as { issues: PackIssue[] }).issues)
    ).toEqual(['not-an-archive '])
    await expect(writePackArchive(new Map([['../x', STYLE]]))).rejects.toThrow('Unsafe path')
  })
})

describe('inspecting a pack file', () => {
  async function packFile(
    edit?: (manifest: TemplatePackManifest) => void,
    extra: [string, Uint8Array][] = []
  ): Promise<Uint8Array> {
    const manifest = await validPack()
    edit?.(manifest)
    return writePackArchive(
      new Map([
        ['pack.json', encoder.encode(JSON.stringify(manifest, null, 2))],
        ['styles/thesis.css', STYLE],
        ['fonts/Lora.ttf', FONT],
        ...extra
      ])
    )
  }

  it('accepts a valid pack and says whether it suits this Pecie version', async () => {
    const accepted = await inspectPackArchive(await packFile(), '0.3.0')
    expect(accepted.ok && accepted.manifest.id).toBe('org.example.thesis')
    expect(accepted.ok && accepted.compatible).toBe(true)
    const tooOld = await inspectPackArchive(await packFile(), '0.2.14')
    expect(tooOld.ok && tooOld.compatible).toBe(false)
  })

  it('stops at the first layer that fails: manifest, then files', async () => {
    const noManifest = await inspectPackArchive(await writePackArchive(new Map([['a.txt', STYLE]])))
    expect(!noManifest.ok && codes(noManifest.issues)).toEqual(['missing-manifest pack.json'])
    const badJson = await inspectPackArchive(
      await writePackArchive(new Map([['pack.json', encoder.encode('{')]]))
    )
    expect(!badJson.ok && codes(badJson.issues)).toEqual(['invalid-json pack.json'])
    const badManifest = await inspectPackArchive(
      await packFile((manifest) => (manifest.version = 'one'))
    )
    expect(!badManifest.ok && codes(badManifest.issues)).toEqual(['invalid-version /version'])
    const extraFile = await inspectPackArchive(await packFile(undefined, [['notes.txt', STYLE]]))
    expect(!extraFile.ok && codes(extraFile.issues)).toEqual(['undeclared-file notes.txt'])
  })
})

describe('building a pack file', () => {
  it('lists every file with its size and hash, so the result passes inspection', async () => {
    const { manifest, archive } = await buildPackArchive(
      { ...(await validPack()), assets: undefined } as Omit<TemplatePackManifest, 'assets'>,
      new Map([
        ['styles/thesis.css', { kind: 'html-template' as const, bytes: STYLE }],
        ['fonts/Lora.ttf', { kind: 'font' as const, bytes: FONT }]
      ])
    )
    expect(manifest.assets.map((asset) => asset.path)).toEqual(['fonts/Lora.ttf', 'styles/thesis.css'])
    const inspection = await inspectPackArchive(archive, '0.2.15')
    expect(inspection.ok && inspection.manifest).toEqual(manifest)
  })
})
