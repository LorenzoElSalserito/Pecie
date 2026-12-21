import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

import { normalizeExternalImages } from './external-images'
import { ProjectService } from './project-service'

const noopIndexAdapter = {
  initialize: () => undefined,
  upsert: () => undefined,
  upsertAttachment: () => undefined,
  removeAttachment: () => undefined,
  remove: () => undefined,
  search: () => ({ nodes: [], content: [], attachments: [] })
}

// A 1×1 transparent PNG.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')

describe('normalizeExternalImages', () => {
  const cleanupPaths: string[] = []

  afterEach(async () => {
    await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { recursive: true, force: true })))
  })

  it('counts, then copies external images into the project and rewrites the links, leaving web and internal images alone', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'pecie-external-images-'))
    cleanupPaths.push(root)
    const service = new ProjectService(undefined, noopIndexAdapter)
    const created = await service.createProject({
      directory: path.join(root, 'workspace'),
      projectName: 'pictures',
      title: 'Pictures',
      language: 'en-US',
      template: 'blank',
      authorProfile: { name: 'Fixture Author', role: 'writer', preferredLanguage: 'en-US' }
    })
    const outside = path.join(root, 'photos', 'harbour at dawn.png')
    await mkdir(path.dirname(outside), { recursive: true })
    await writeFile(outside, PNG)
    const page = created.binder.nodes.find((node) => node.path === 'docs/chapters/documento-iniziale.md')
    const pagePath = path.join(created.projectPath, page?.path ?? '')
    const original = await readFile(pagePath, 'utf8')
    await writeFile(
      pagePath,
      [
        original.trimEnd(),
        `![Dawn](${outside})`,
        `![Again](${pathToFileURL(outside).href} "same picture")`,
        '![Gone](/nowhere/lost.png)',
        '![Doc](/nowhere/notes.pdf)',
        '![Web](https://example.com/a.png)',
        ''
      ].join('\n'),
      'utf8'
    )

    const dryRun = await normalizeExternalImages(service, { projectPath: created.projectPath, dryRun: true })
    expect(dryRun).toEqual({
      importable: 2,
      imported: 0,
      documentsUpdated: 0,
      unresolved: [
        { documentTitle: page?.title, source: '/nowhere/lost.png', reason: 'missing' },
        { documentTitle: page?.title, source: '/nowhere/notes.pdf', reason: 'unsupported' }
      ]
    })
    expect(await readFile(pagePath, 'utf8')).toContain(`![Dawn](${outside})`)

    const run = await normalizeExternalImages(service, { projectPath: created.projectPath, dryRun: false })
    expect(run.imported).toBe(2)
    expect(run.documentsUpdated).toBe(1)
    const rewritten = await readFile(pagePath, 'utf8')
    expect(rewritten).toMatch(/!\[Dawn\]\(\.\.\/\.\.\/assets\/media\/harbour-at-dawn-[0-9a-f]{8}\.png\)/)
    expect(rewritten).toMatch(/!\[Again\]\(\.\.\/\.\.\/assets\/media\/harbour-at-dawn-[0-9a-f]{8}\.png "same picture"\)/)
    expect(rewritten).toContain('![Web](https://example.com/a.png)')
    const project = JSON.parse(await readFile(path.join(created.projectPath, 'project.json'), 'utf8')) as { assets: unknown[] }
    expect(project.assets).toHaveLength(1)

    // Once inside, nothing is left to bring in.
    expect((await normalizeExternalImages(service, { projectPath: created.projectPath, dryRun: true })).importable).toBe(0)
  })
})
