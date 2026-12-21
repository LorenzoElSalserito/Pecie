import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { bibliographyTitles, getDefaultExportProfiles, projectTemplateText } from '@pecie/domain'
import { BINDER_STARTER_LANGUAGES, buildPackArchive } from '@pecie/pack-contract'
import type { CreateProjectRequest } from '@pecie/schemas'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { ProjectService } from '../project/project-service'
import { TemplatePackService } from './template-pack-service'

const PACK = 'org.example.press'
let folder: string
let packs: TemplatePackService

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'pecie-structures-'))
  packs = new TemplatePackService(join(folder, 'app-data'), '0.2.21')
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const structure = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  format: 'pecie-binder-starter',
  formatVersion: 1,
  id: 'newsletter',
  language: 'en-US',
  name: 'Newsletter',
  description: 'A monthly issue.',
  documentKind: 'journal',
  exportProfile: 'news-html',
  nodes: [
    { type: 'document', title: 'Opening', body: '# {title}\n\n{author}, {institution|Our school}\n' },
    { type: 'folder', title: 'Stories', children: [{ type: 'document', title: '../../Ship: ahoy!' }] },
    { type: 'document', title: 'Checklist', body: 'Call the printer.\n', includeInExport: false }
  ],
  ...extra
})

async function install(structures: Record<string, unknown>[], profile: Record<string, unknown> = {}): Promise<string> {
  const base = getDefaultExportProfiles('journal').find((entry) => entry.format === 'html') ?? getDefaultExportProfiles('journal')[0]
  const json = (value: unknown): Uint8Array => new TextEncoder().encode(JSON.stringify(value))
  const { archive } = await buildPackArchive(
    {
      format: 'pecie-template-pack',
      formatVersion: 1,
      id: PACK,
      version: '1.0.0',
      title: 'Press',
      publisher: { name: 'Example' },
      license: 'MIT',
      compatibility: { pecie: '>=0.2.21' },
      textStyles: [{ id: 'kicker', name: 'Kicker', kind: 'paragraph' }]
    },
    new Map<string, { kind: 'export-profile' | 'binder-starter'; bytes: Uint8Array }>([
      ['profiles/news.json', { kind: 'export-profile' as const, bytes: json({ ...base, id: 'news-html', label: 'News', ...profile }) }],
      ...structures.map(
        (entry, index) => [`structures/${index}.json`, { kind: 'binder-starter' as const, bytes: json(entry) }] as const
      )
    ])
  )
  const file = join(folder, 'press.pe-template')
  await writeFile(file, archive)
  return (await packs.installPack(file)).status
}

async function create(language: CreateProjectRequest['language'] = 'en-US', structureId = 'newsletter') {
  const packStructure = { packId: PACK, structureId }
  return new ProjectService().createProject(
    {
      directory: folder,
      projectName: 'april',
      title: 'April issue',
      language,
      template: 'blank',
      packStructure,
      authorProfile: { name: 'Ada', role: 'author', preferredLanguage: language }
    },
    await packs.projectStructure(packStructure, language)
  )
}

describe('project structures of a pack', () => {
  it('lists each structure once, with its languages', async () => {
    await install([structure(), structure({ language: 'it-IT', name: 'Bollettino', description: undefined }), structure({ id: 'supplement', name: 'Supplement' })])
    expect((await packs.listPacks()).packs[0].structures).toEqual([
      {
        id: 'newsletter',
        documentKind: 'journal',
        texts: [
          { language: 'en-US', name: 'Newsletter', description: 'A monthly issue.' },
          { language: 'it-IT', name: 'Bollettino', description: '' }
        ]
      },
      { id: 'supplement', documentKind: 'journal', texts: [{ language: 'en-US', name: 'Supplement', description: 'A monthly issue.' }] }
    ])
  })

  it('creates a project with its pages, the places for notes and the pack’s profiles and styles', async () => {
    await install([structure()])
    const { projectPath, binder, manifest, project } = await create()

    expect(project.documentKind).toBe('journal')
    expect(manifest.defaultExportProfile).toBe('news-html')
    const byId = new Map(binder.nodes.map((node) => [node.id, node]))
    const root = byId.get('root')!
    expect(root.title).toBe('Newsletter')
    expect(root.children!.map((id) => byId.get(id)!.title)).toEqual(['Opening', 'Stories', 'Checklist', projectTemplateText('en-US').hub])
    expect(binder.nodes.filter((node) => node.path?.startsWith('docs/')).map((node) => node.path)).toEqual([
      'docs/chapters/001-opening.md',
      'docs/chapters/003-ship-ahoy.md',
      'docs/chapters/004-checklist.md'
    ])

    const opening = await readFile(join(projectPath, 'docs/chapters/001-opening.md'), 'utf8')
    expect(opening).toContain('# April issue\n\nAda, Our school\n')
    expect(await readFile(join(projectPath, 'docs/chapters/003-ship-ahoy.md'), 'utf8')).toContain('# ../../Ship: ahoy!')
    expect(await readFile(join(projectPath, 'docs/chapters/004-checklist.md'), 'utf8')).toContain('includeInExport: false')

    const profiles = await readdir(join(projectPath, 'exports/profiles'))
    expect(profiles).toContain('news-html.json')
    expect(profiles.length).toBe(getDefaultExportProfiles('journal').length + 1)
    expect((await packs.listProjectTextStyles(projectPath)).styles.map((style) => style.name)).toEqual(['Kicker'])
  })

  it('uses the project’s language, then English', async () => {
    await install([structure({ language: 'it-IT', name: 'Bollettino' }), structure()])
    expect((await create('it-IT')).binder.nodes[0].title).toBe('Bollettino')
    await rm(join(folder, 'april.pe'), { recursive: true })
    const french = await create('fr-FR')
    expect(french.binder.nodes[0].title).toBe('Newsletter')
    expect(french.binder.nodes.map((node) => node.title)).toContain(projectTemplateText('fr-FR').hub)
  })

  it('keeps the languages of the contract equal to those of the projects', () => {
    expect([...BINDER_STARTER_LANGUAGES].sort()).toEqual(Object.keys(bibliographyTitles()).sort())
  })

  it('says so when the structure is gone, and leaves no half-made project', async () => {
    await install([structure()])
    await expect(create('en-US', 'other')).rejects.toMatchObject({ code: 'project-structure-unavailable' })
    await packs.removePack(PACK)
    await expect(create()).rejects.toMatchObject({ code: 'project-structure-unavailable' })

    // The profile points to a template the pack does not have, which only shows when it is added to a project.
    expect(await install([structure()], { template: 'missing.html' })).toBe('installed')
    await expect(create()).rejects.toMatchObject({ code: 'project-structure-unavailable' })
    expect(await readdir(folder)).not.toContain('april.pe')
  })

  it('never touches a project that is already there', async () => {
    await install([structure()], { template: 'missing.html' })
    await writeFile(join(folder, 'april.pe'), 'mine')
    await expect(create()).rejects.toMatchObject({ code: 'project-exists' })
    expect(await readFile(join(folder, 'april.pe'), 'utf8')).toBe('mine')
  })
})
