import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { buildPackArchive, type TemplatePackManifest } from '@pecie/pack-contract'
import { afterEach, describe, expect, it } from 'vitest'

import { TemplatePackService } from './template-pack-service'

const encoder = new TextEncoder()
const folders: string[] = []

afterEach(async () => {
  await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })))
})

async function setup(): Promise<{
  service: TemplatePackService
  folder: string
  packFile: (version: string, range?: string) => Promise<string>
}> {
  const folder = await mkdtemp(join(tmpdir(), 'pecie-packs-'))
  folders.push(folder)
  const service = new TemplatePackService(join(folder, 'app-data'), '0.2.15')
  const packFile = async (version: string, range = '>=0.2.15 <0.4.0'): Promise<string> => {
    const manifest: Omit<TemplatePackManifest, 'assets'> = {
      format: 'pecie-template-pack',
      formatVersion: 1,
      id: 'org.example.thesis',
      version,
      title: 'Thesis',
      description: 'A thesis layout.',
      publisher: { name: 'Example' },
      license: 'MIT',
      compatibility: { pecie: range }
    }
    const { archive } = await buildPackArchive(
      manifest,
      new Map([
        [
          'styles/thesis.css',
          { kind: 'html-template' as const, bytes: encoder.encode(`/* ${version} */`) }
        ]
      ])
    )
    const path = join(folder, `thesis-${version}.pe-template`)
    await writeFile(path, archive)
    return path
  }
  return { service, folder, packFile }
}

describe('TemplatePackService', () => {
  it('installs a pack, lists it, and leaves the same version alone', async () => {
    const { service, packFile } = await setup()
    expect((await service.listPacks()).packs).toEqual([])

    const installed = await service.installPack(await packFile('1.0.0'))
    expect(installed.status).toBe('installed')
    expect(installed.pack).toMatchObject({
      id: 'org.example.thesis',
      version: '1.0.0',
      title: 'Thesis',
      publisher: 'Example',
      compatible: true
    })
    expect(installed.pack?.previousVersion).toBeUndefined()
    expect(installed.packs).toHaveLength(1)

    expect((await service.installPack(await packFile('1.0.0'))).status).toBe('unchanged')
  })

  it('keeps the replaced version after an update and can switch back and forth', async () => {
    const { service, folder, packFile } = await setup()
    await service.installPack(await packFile('1.0.0'))
    const updated = await service.installPack(await packFile('1.1.0'))
    expect(updated.status).toBe('updated')
    expect(updated.pack).toMatchObject({ version: '1.1.0', previousVersion: '1.0.0' })

    const restored = await service.restorePreviousPack('org.example.thesis')
    expect(restored.packs[0]).toMatchObject({ version: '1.0.0', previousVersion: '1.1.0' })
    const again = await service.restorePreviousPack('org.example.thesis')
    expect(again.packs[0]).toMatchObject({ version: '1.1.0', previousVersion: '1.0.0' })

    // Nothing is left behind from the staging and swap steps.
    expect(
      (await readdir(join(folder, 'app-data', 'template-packs', 'org.example.thesis'))).sort()
    ).toEqual(['current', 'install.json', 'previous'])
  })

  it('refuses broken and incompatible packs without touching what is installed', async () => {
    const { service, folder, packFile } = await setup()
    await service.installPack(await packFile('1.0.0'))

    const broken = join(folder, 'broken.pe-template')
    await writeFile(broken, 'not a pack')
    const rejected = await service.installPack(broken)
    expect(rejected.status).toBe('rejected')
    expect(rejected.issues).toEqual([{ code: 'not-an-archive', path: '' }])

    const incompatible = await service.installPack(await packFile('2.0.0', '>=0.5.0'))
    expect(incompatible.status).toBe('incompatible')
    expect(incompatible.issues).toEqual([
      { code: 'incompatible', path: '/compatibility/pecie', detail: '>=0.5.0' }
    ])

    expect((await service.installPack(join(folder, 'nowhere.pe-template'))).status).toBe('rejected')
    expect((await service.listPacks()).packs.map((pack) => pack.version)).toEqual(['1.0.0'])
  })

  it('removes a pack, and ignores ids that are not pack ids', async () => {
    const { service, folder, packFile } = await setup()
    await service.installPack(await packFile('1.0.0'))
    expect((await service.removePack('../app-data')).packs).toHaveLength(1)
    expect((await service.restorePreviousPack('org.example.thesis')).packs[0].version).toBe('1.0.0')
    expect((await service.removePack('org.example.thesis')).packs).toEqual([])
    expect(await readdir(join(folder, 'app-data', 'template-packs'))).toEqual([])
  })

  describe('adding a pack to a project', () => {
    const profile = (id: string, label: string, extra: Record<string, unknown> = {}): Uint8Array =>
      encoder.encode(
        JSON.stringify({
          id,
          schemaVersion: 1,
          label,
          format: 'html',
          include: {},
          output: { filenameFrom: 'project.title', directory: 'exports/out' },
          ...extra
        })
      )

    async function installProfilePack(
      service: TemplatePackService,
      folder: string,
      profiles: [string, Uint8Array][]
    ): Promise<void> {
      const { archive } = await buildPackArchive(
        {
          format: 'pecie-template-pack',
          formatVersion: 1,
          id: 'org.example.styles',
          version: '1.0.0',
          title: 'Styles',
          publisher: { name: 'Example' },
          license: 'MIT',
          compatibility: { pecie: '>=0.2.15' }
        },
        new Map<string, { kind: 'export-profile' | 'html-template'; bytes: Uint8Array }>([
          ...profiles.map(
            ([path, bytes]) => [path, { kind: 'export-profile' as const, bytes }] as const
          ),
          [
            'templates/page.html',
            { kind: 'html-template' as const, bytes: encoder.encode('<html>$body$</html>') }
          ]
        ])
      )
      const file = join(folder, 'styles.pe-template')
      await writeFile(file, archive)
      expect((await service.installPack(file)).status).toBe('installed')
    }

    it('copies export profiles and the files they use, and replaces them when added again', async () => {
      const { service, folder } = await setup()
      await installProfilePack(service, folder, [
        ['profiles/web.json', profile('web-page', 'Web page', { template: 'templates/page.html' })]
      ])
      expect((await service.listPacks()).packs[0].exportProfileCount).toBe(1)
      const project = join(folder, 'Book.pe')
      await mkdir(project)

      const added = await service.addToProject('org.example.styles', project)
      expect(added).toEqual({ status: 'added', added: ['Web page'], addedStyles: [], issues: [] })
      const written = JSON.parse(
        await readFile(join(project, 'exports/profiles/web-page.json'), 'utf8')
      )
      expect(written.template).toBe('exports/packs/org.example.styles/templates/page.html')
      expect(await readFile(join(project, written.template), 'utf8')).toBe('<html>$body$</html>')

      expect((await service.addToProject('org.example.styles', project)).status).toBe('added')
    })

    it('never overwrites a profile the project already had, and refuses profiles that point outside the pack', async () => {
      const { service, folder } = await setup()
      await installProfilePack(service, folder, [
        ['profiles/web.json', profile('web-page', 'Web page')],
        ['profiles/bad.json', profile('bad', 'Bad', { theme: 'themes/missing.css' })]
      ])
      const project = join(folder, 'Thesis.pe')
      await mkdir(join(project, 'exports/profiles'), { recursive: true })
      await writeFile(join(project, 'exports/profiles/web-page.json'), '{"mine": true}')

      const result = await service.addToProject('org.example.styles', project)
      expect(result.status).toBe('rejected')
      expect(result.issues).toEqual([
        { code: 'unknown-reference', path: 'profiles/bad.json', detail: 'themes/missing.css' },
        { code: 'profile-exists', path: 'profiles/web.json', detail: 'Web page' }
      ])
      expect(await readFile(join(project, 'exports/profiles/web-page.json'), 'utf8')).toBe(
        '{"mine": true}'
      )
      expect((await service.addToProject('org.example.thesis', project)).status).toBe('rejected')
    })

    it('brings the page masters of the pack with the images they show', async () => {
      const { service, folder } = await setup()
      const pages = (id: string, pageLayout: string): Uint8Array =>
        profile(id, id, { format: 'pdf', engine: 'weasyprint', pageLayout })
      const { archive } = await buildPackArchive(
        {
          format: 'pecie-template-pack',
          formatVersion: 1,
          id: 'org.example.pages',
          version: '1.0.0',
          title: 'Pages',
          publisher: { name: 'Example' },
          license: 'MIT',
          compatibility: { pecie: '>=0.2.15' },
          pageMasters: [
            {
              id: 'cover',
              role: 'cover',
              size: { width: 210, height: 297 },
              margins: { top: 0, right: 0, bottom: 0, left: 0 },
              zones: [
                {
                  id: 'brand',
                  layout: 'stack',
                  frame: { x: 10, y: 10, width: 50, height: 50 },
                  blocks: [{ id: 'logo', kind: 'logo', assetPath: 'brand/logo.svg' }]
                }
              ]
            }
          ]
        },
        new Map<string, { kind: 'export-profile' | 'brand-asset'; bytes: Uint8Array }>([
          ['profiles/pages.json', { kind: 'export-profile', bytes: pages('pages', 'pack.json') }],
          ['brand/logo.svg', { kind: 'brand-asset', bytes: encoder.encode('<svg/>') }],
          ['brand/unused.svg', { kind: 'brand-asset', bytes: encoder.encode('<svg/>') }]
        ])
      )
      const file = join(folder, 'pages.pe-template')
      await writeFile(file, archive)
      expect((await service.installPack(file)).status).toBe('installed')
      const project = join(folder, 'Pages.pe')
      await mkdir(project)
      expect((await service.addToProject('org.example.pages', project)).status).toBe('added')
      const written = JSON.parse(await readFile(join(project, 'exports/profiles/pages.json'), 'utf8'))
      expect(written.pageLayout).toBe('exports/packs/org.example.pages/pack.json')
      const packFolder = join(project, 'exports/packs/org.example.pages')
      expect((await readdir(packFolder)).sort()).toEqual(['brand', 'pack-record.json', 'pack.json'])
      expect(await readdir(join(packFolder, 'brand'))).toEqual(['logo.svg'])

      await installProfilePack(service, folder, [['profiles/pages.json', pages('other', 'pack.json')]])
      expect((await service.addToProject('org.example.styles', project)).issues).toEqual([
        { code: 'unknown-reference', path: 'profiles/pages.json', detail: 'pack.json' }
      ])
    })

    it('brings the text styles of the pack, with their fonts, until a version without them', async () => {
      const { service, folder } = await setup()
      const install = async (version: string, extra: Partial<TemplatePackManifest>): Promise<void> => {
        const font = (path: string): [string, { kind: 'font'; bytes: Uint8Array }] => [path, { kind: 'font', bytes: encoder.encode(path) }]
        const { archive } = await buildPackArchive(
          {
            format: 'pecie-template-pack',
            formatVersion: 1,
            id: 'org.example.screenplay',
            version,
            title: 'Screenplay',
            publisher: { name: 'Example' },
            license: 'MIT',
            compatibility: { pecie: '>=0.2.15' },
            ...extra
          },
          new Map<string, { kind: 'export-profile' | 'font'; bytes: Uint8Array }>([
            ...(version === '2.0.0' ? ([['profiles/web.json', { kind: 'export-profile', bytes: profile('web', 'Web') }]] as const) : []),
            font('fonts/used.ttf'),
            font('fonts/closed.ttf'),
            font('fonts/unused.ttf')
          ])
        )
        const file = join(folder, `screenplay-${version}.pe-template`)
        await writeFile(file, archive)
        await service.installPack(file)
      }
      const font = (family: string, file: string, embeddingAllowed = true) => ({ family, path: `fonts/${file}.ttf`, license: 'OFL-1.1', embeddingAllowed })
      await install('1.0.0', {
        documentKinds: ['screenplay'],
        fonts: [font('Used', 'used'), font('Closed', 'closed', false), font('Unused', 'unused')],
        textStyles: [
          { id: 'scene', name: 'Scene heading', kind: 'paragraph', look: { fontFamily: 'Used' } },
          { id: 'cue', name: 'Cue', kind: 'text', look: { fontFamily: 'Closed' } }
        ]
      })
      expect((await service.listPacks()).packs[0]).toMatchObject({ exportProfileCount: 0, textStyleCount: 2, documentKinds: ['screenplay'] })

      const project = join(folder, 'Film.pe')
      await mkdir(project)
      expect(await service.listProjectTextStyles(project)).toEqual({ styles: [] })
      expect(await service.addToProject('org.example.screenplay', project)).toEqual({
        status: 'added',
        added: [],
        addedStyles: ['Scene heading', 'Cue'],
        issues: []
      })
      expect(await readdir(join(project, 'exports/packs/org.example.screenplay/fonts'))).toEqual(['used.ttf'])
      expect((await service.listProjectTextStyles(project)).styles).toMatchObject([
        { id: 'scene', name: 'Scene heading', packTitle: 'Screenplay' },
        { id: 'cue', name: 'Cue' }
      ])

      await install('2.0.0', {})
      expect((await service.addToProject('org.example.screenplay', project)).addedStyles).toEqual([])
      expect(await service.listProjectTextStyles(project)).toEqual({ styles: [] })
    })
  })
})
