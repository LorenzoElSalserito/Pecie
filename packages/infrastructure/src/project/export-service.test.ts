import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { readUserError } from '@pecie/schemas'

import { ProjectFileSystem } from '../fs/project-file-system'
import { ProjectService } from './project-service'
import { ExportService } from './export-service'
import { ExportRuntimeResolver } from '../export/export-runtime-resolver'

const noopIndexAdapter = {
  initialize: () => undefined,
  upsert: () => undefined,
  upsertAttachment: () => undefined,
  removeAttachment: () => undefined,
  remove: () => undefined,
  search: () => ({ nodes: [], content: [], attachments: [] })
}

function createRuntimeResolverStub(
  binaryPath = '/bundled/runtime/pandoc',
  onResolve?: (request: { capabilityId: string; allowSystemFallback: boolean }) => void
): ExportRuntimeResolver {
  return {
    getRuntimeCapabilities: async () => ({
      capabilities: []
    }),
    resolveBinary: async (request: { capabilityId: string; allowSystemFallback: boolean }) => {
      onResolve?.(request)
      return {
        capabilityId: request.capabilityId,
        source: 'bundled',
        executablePath:
          request.capabilityId === 'weasyprint'
            ? '/bundled/runtime/weasyprint/bin/weasyprint'
            : binaryPath
      }
    }
  } as unknown as ExportRuntimeResolver
}

describe('ExportService', () => {
  const cleanupPaths: string[] = []

  afterEach(async () => {
    await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { force: true, recursive: true })))
  })

  async function createProject(template: Parameters<ProjectService['createProject']>[0]['template'] = 'thesis') {
    const baseDirectory = await mkdtemp(path.join(tmpdir(), 'pecie-export-service-'))
    cleanupPaths.push(baseDirectory)

    const service = new ProjectService(undefined, noopIndexAdapter)
    return service.createProject({
      directory: baseDirectory,
      projectName: `${template}-demo`,
      title: `${template} demo`,
      language: 'it-IT',
      template,
      authorProfile: {
        name: 'Fixture Author',
        role: 'writer',
        preferredLanguage: 'it-IT'
      }
    })
  }

  it('lists valid export profiles and exposes the project default', async () => {
    const project = await createProject('thesis')
    const exportService = new ExportService()

    const response = await exportService.listProfiles({
      projectPath: project.projectPath
    })

    expect(response.defaultProfileId).toBe('thesis-pdf')
    expect(response.diagnostics).toEqual([])
    expect(response.profiles.some((profile) => profile.id === 'thesis-pdf' && profile.isDefault)).toBe(true)
    expect(
      response.profiles.some(
        (profile) => profile.id === 'thesis-markdown-pdf' && profile.engine === 'weasyprint'
      )
    ).toBe(true)
    expect(new Set(response.profiles.map((profile) => profile.format))).toEqual(
      new Set(['pdf', 'docx', 'odt', 'rtf', 'epub', 'html', 'latex', 'jats', 'tei', 'md', 'txt'])
    )
  })

  it('backfills missing profiles before listing them', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const exportService = new ExportService(fileSystem)

    await fileSystem.deleteEntry(project.projectPath, 'exports/profiles/blank-html.json')
    await fileSystem.deleteEntry(project.projectPath, 'exports/profiles/blank-jats.json')
    await fileSystem.deleteEntry(project.projectPath, 'exports/profiles/blank-tei.json')

    const response = await exportService.listProfiles({
      projectPath: project.projectPath
    })

    expect(response.profiles.some((profile) => profile.id === 'blank-html')).toBe(true)
    expect(response.profiles.some((profile) => profile.id === 'blank-jats')).toBe(true)
    expect(response.profiles.some((profile) => profile.id === 'blank-tei')).toBe(true)
  })

  it('renders export preview artifacts only under cache/preview/export-step', async () => {
    const project = await createProject('blank')
    const exportService = new ExportService()

    const response = await exportService.renderPreview(
      {
        projectPath: project.projectPath,
        profileId: 'blank-html',
        scope: 'whole-project'
      },
      'performance'
    )

    expect(response.status).toBe('ready')
    expect(response.previewKind).toBe('visual')
    expect(response.preview?.pages.every((page) => page.previewAssetRelPath.startsWith('cache/preview/export-step/'))).toBe(true)
  })

  it('prunes stale export preview artifacts after repeated preview renders', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const exportService = new ExportService(fileSystem)
    const documentNode = project.binder.nodes.find((node) => node.type === 'document' && node.path)
    const generatedKeys: string[] = []

    for (let revision = 0; revision < 11; revision += 1) {
      await fileSystem.writeText(
        project.projectPath,
        documentNode!.path!,
        `---\ntitle: Export preview ${revision}\n---\n# Export preview ${revision}\n\n${'Body '.repeat(700)}${revision}`
      )
      const response = await exportService.renderPreview(
        {
          projectPath: project.projectPath,
          profileId: 'blank-html',
          scope: 'whole-project'
        },
        'performance'
      )
      generatedKeys.push(response.preview!.cacheKey)
    }

    const cacheEntries = await fileSystem.listEntries(project.projectPath, 'cache/preview/export-step')
    const artifactDirectories = cacheEntries.filter((entry) => entry.isDirectory())
    expect(artifactDirectories.length).toBeLessThanOrEqual(8)
    expect(artifactDirectories.length).toBeLessThan(generatedKeys.length)
    await expect(
      fileSystem.statEntry(project.projectPath, `cache/preview/export-step/${generatedKeys.at(-1)}/preview.json`)
    ).resolves.toBeTruthy()
  })

  it('renders JATS preview text from the structured export artifact', async () => {
    const project = await createProject('blank')
    const exportService = new ExportService(
      new ProjectFileSystem(),
      async (_file, args) => {
        const outputIndex = args.findIndex((arg) => arg === '-o')
        const outputPath = args[outputIndex + 1]
        await writeFile(outputPath, '<article><body><sec><p>Blank export preview</p></sec></body></article>', 'utf8')
        return {}
      },
      createRuntimeResolverStub()
    )

    const response = await exportService.renderPreview(
      {
        projectPath: project.projectPath,
        profileId: 'blank-jats',
        scope: 'whole-project'
      },
      'performance'
    )

    expect(response.status).toBe('ready')
    expect(response.previewKind).toBe('text')
    expect(response.previewText).toContain('<article>')
    expect(response.previewText).toContain('Blank export preview')
  })

  it('renders EPUB preview as continuous reader text', async () => {
    const project = await createProject('blank')
    const exportService = new ExportService()

    const response = await exportService.renderPreview(
      {
        projectPath: project.projectPath,
        profileId: 'blank-epub',
        scope: 'whole-project'
      },
      'performance'
    )

    expect(response.status).toBe('ready')
    expect(response.previewKind).toBe('reader')
    expect(response.previewText).toBeDefined()
    expect(response.previewText).not.toContain('# ')
  })

  it('exports markdown using a profile and excludes documents flagged out of export', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const outputPath = path.join(project.projectPath, 'exports/out/blank-export.md')
    const noteNode = project.binder.nodes.find((node) => node.path?.includes('research/notes/'))
    let capturedPayload = ''

    const exportService = new ExportService(
      fileSystem,
      async (_file, args) => {
        const inputIndex = 0
        const outputIndex = args.findIndex((arg) => arg === '-o')
        const inputPath = args[inputIndex]
        const targetPath = args[outputIndex + 1]
        const payload = await readFile(inputPath, 'utf8')
        capturedPayload = payload
        await writeFile(targetPath, payload, 'utf8')
        return {}
      },
      createRuntimeResolverStub()
    )

    expect(noteNode?.path).toBeTruthy()

    await fileSystem.writeJson(project.projectPath, 'exports/profiles/test-md.json', {
      id: 'test-md',
      schemaVersion: 1,
      label: 'Markdown workspace export',
      format: 'md',
      include: {
        excludeFrontmatter: {
          includeInExport: false
        }
      },
      output: {
        filenameFrom: 'project.title',
        directory: 'exports/out'
      }
    })
    await fileSystem.writeText(
      project.projectPath,
      noteNode?.path ?? 'research/notes/test.md',
      ['---', 'title: Nota interna', 'includeInExport: false', '---', '', 'MARCATORE-DA-ESCLUDERE'].join('\n')
    )

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'test-md',
      format: 'md',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(true)
    const exported = await readFile(outputPath, 'utf8')
    expect(capturedPayload).not.toContain('MARCATORE-DA-ESCLUDERE')
    expect(exported).toContain('blank demo')
    expect(exported).not.toContain('MARCATORE-DA-ESCLUDERE')
  })

  it('exports markdown through pandoc so citations and bibliography can be materialized', async () => {
    const project = await createProject('blank')
    const outputPath = path.join(project.projectPath, 'exports/out/blank-native.md')
    let runnerInvoked = false
    const exportService = new ExportService(
      new ProjectFileSystem(),
      async (_file, args) => {
        runnerInvoked = true
        const outputIndex = args.findIndex((arg) => arg === '-o')
        const targetPath = args[outputIndex + 1]
        await writeFile(targetPath, '# Exported through pandoc\n\nReferences\n\n- Alpha Source\n', 'utf8')
        return {}
      },
      createRuntimeResolverStub()
    )

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'blank-md',
      format: 'md',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(true)
    expect(runnerInvoked).toBe(true)
    expect(await readFile(outputPath, 'utf8')).toContain('Alpha Source')
  })

  it('materializes visual blocks as local svg image assets before every export pipeline', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const outputPath = path.join(project.projectPath, 'exports/out/visual-export.md')
    const documentNode = project.binder.nodes.find((node) => node.type === 'document' && node.path)
    let capturedPayload = ''
    const exportService = new ExportService(
      fileSystem,
      async (_file, args) => {
        const inputPath = args[0]
        const outputIndex = args.findIndex((arg) => arg === '-o')
        capturedPayload = await readFile(inputPath, 'utf8')
        await writeFile(args[outputIndex + 1], capturedPayload, 'utf8')
        return {}
      },
      createRuntimeResolverStub()
    )

    await fileSystem.writeText(
      project.projectPath,
      documentNode!.path!,
      [
        '---',
        'title: Visuali',
        '---',
        '',
        '```mermaid',
        'flowchart TD',
        '  A[Idea] --> B[Bozza]',
        '```',
        '',
        '```markmap',
        '# Tesi',
        '## Metodo',
        '```',
        '',
        '```chart',
        '{',
        '  "kind": "chart",',
        '  "chartType": "bar",',
        '  "xKey": "capitolo",',
        '  "yKeys": ["parole"],',
        '  "data": [{ "capitolo": "Intro", "parole": 1200 }]',
        '}',
        '```'
      ].join('\n')
    )

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'blank-md',
      format: 'md',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(true)
    expect(capturedPayload).toContain('![Diagramma 1](')
    expect(capturedPayload).toContain('/exports/visual-assets/')
    expect(capturedPayload).toContain('![Mappa mentale 2](')
    expect(capturedPayload).toContain('![Grafico 3](')
    const visualAssetEntries = await fileSystem.listEntries(project.projectPath, 'exports/visual-assets')
    const visualAssetNames = visualAssetEntries.map((entry) => entry.name).sort()
    expect(visualAssetNames.some((name) => name.endsWith('-1-mermaid.svg'))).toBe(true)
    expect(visualAssetNames.some((name) => name.endsWith('-2-markmap.svg'))).toBe(true)
    expect(visualAssetNames.some((name) => name.endsWith('-3-chart.svg'))).toBe(true)
    await expect(
      readFile(path.join(project.projectPath, 'exports/visual-assets', visualAssetNames.find((name) => name.endsWith('-3-chart.svg'))!), 'utf8')
    ).resolves.toContain('<svg')
  })

  it('builds markdown-style pdf exports with weasyprint and css theme assets', async () => {
    const project = await createProject('blank')
    let capturedArgs: string[] = []
    const outputPath = path.join(project.projectPath, 'exports/out/blank-markdown.pdf')
    const exportService = new ExportService(
      new ProjectFileSystem(),
      async (_file, args) => {
        capturedArgs = args
        await writeFile(outputPath, '%PDF-1.7\n', 'utf8')
        return {}
      },
      createRuntimeResolverStub('/bundled/runtime/pandoc')
    )

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'blank-markdown-pdf',
      format: 'pdf',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(true)
    expect(capturedArgs).toContain('--pdf-engine=/bundled/runtime/weasyprint/bin/weasyprint')
    expect(capturedArgs).toContain('--standalone')
    expect(capturedArgs).toContain('--css')
    expect(capturedArgs[capturedArgs.indexOf('--css') + 1]).toContain('exports/themes/github-markdown.css')
  })

  it('embeds the bundled typefaces of the theme and of the text in pdf exports', async () => {
    const project = await createProject('blank')
    const pagePath = path.join(project.projectPath, 'docs/chapters/documento-iniziale.md')
    await writeFile(pagePath, `${await readFile(pagePath, 'utf8')}\n\nA [quiet harbour]{.font-lora} at dawn.\n`, 'utf8')
    const outputPath = path.join(project.projectPath, 'exports/out/blank-fonts.pdf')
    let fontCss = ''
    let cssArgs: string[] = []
    const exportService = new ExportService(
      new ProjectFileSystem(),
      async (_file, args) => {
        cssArgs = args.filter((_arg, index) => args[index - 1] === '--css')
        fontCss = await readFile(cssArgs[0] ?? '', 'utf8')
        await writeFile(outputPath, '%PDF-1.7\n', 'utf8')
        return {}
      },
      createRuntimeResolverStub('/bundled/runtime/pandoc'),
      ['/missing/fonts', path.resolve(__dirname, '../../../../apps/desktop/src/renderer/src/asset/fonts')]
    )

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'blank-markdown-pdf',
      format: 'pdf',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(true)
    expect(cssArgs[0]).toMatch(/pecie-fonts\.css$/)
    expect(cssArgs[1]).toContain('exports/themes/github-markdown.css')
    expect(cssArgs.at(-1)).toMatch(/pecie-font-widths\.css$/)
    for (const family of ['Source Serif 4', 'IBM Plex Mono', 'Lora']) {
      expect(fontCss).toContain(`font-family: '${family}';`)
    }
    expect(fontCss).not.toContain("font-family: 'Inter';")
    expect(fontCss).toContain(".font-lora { font-family: 'Lora'")
  })

  it('requires a bundled weasyprint sidecar for markdown-style pdf exports', async () => {
    const project = await createProject('blank')
    const outputPath = path.join(project.projectPath, 'exports/out/blank-markdown.pdf')
    const exportService = new ExportService(
      new ProjectFileSystem(),
      async () => {
        await writeFile(outputPath, '%PDF-1.7\n', 'utf8')
        return {}
      },
      {
        getRuntimeCapabilities: async () => ({ capabilities: [] }),
        resolveBinary: async (request: { capabilityId: string }) => {
          if (request.capabilityId === 'weasyprint') {
            throw new Error('Runtime export capability non disponibile: weasyprint.')
          }

          return {
            capabilityId: request.capabilityId,
            source: 'bundled',
            executablePath: '/bundled/runtime/pandoc'
          }
        }
      } as unknown as ExportRuntimeResolver
    )

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'blank-markdown-pdf',
      format: 'pdf',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(false)
    expect(response.log[0]).toContain('weasyprint')
  })

  it('uses the runtime resolver to select the pandoc executable', async () => {
    const project = await createProject('blank')
    let capturedBinary = ''
    let capturedResolveRequest: { capabilityId: string; allowSystemFallback: boolean } | undefined
    const outputPath = path.join(project.projectPath, 'exports/out/blank-export.docx')
    const exportService = new ExportService(
      new ProjectFileSystem(),
      async (file) => {
        capturedBinary = file
        await writeFile(outputPath, 'docx', 'utf8')
        return {}
      },
      createRuntimeResolverStub('/opt/pecie/runtime/pandoc', (request) => {
        capturedResolveRequest = request
      })
    )

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'blank-docx',
      format: 'docx',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(true)
    expect(capturedBinary).toBe('/opt/pecie/runtime/pandoc')
    expect(capturedResolveRequest).toEqual({
      capabilityId: 'pandoc',
      allowSystemFallback: false
    })
  })

  it('rejects final exports outside the canonical exports/out directory', async () => {
    const project = await createProject('blank')
    const exportService = new ExportService()

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'blank-docx',
      format: 'md',
      outputPath: path.join(path.dirname(project.projectPath), 'outside.md'),
      scope: 'whole-project'
    })

    expect(response.success).toBe(false)
    expect(response.log[0]).toMatch(/export-write-guard/i)
  })

  it('hands titles and names to pandoc as plain text, not as Markdown', async () => {
    const project = await createProject('blank')
    const manifestPath = path.join(project.projectPath, 'project.json')
    const metadata = JSON.parse(await readFile(manifestPath, 'utf8')) as Record<string, unknown>
    await writeFile(manifestPath, JSON.stringify({ ...metadata, title: 'A <work> & *study* "now"' }))
    let payload = ''
    const exportService = new ExportService(
      new ProjectFileSystem(),
      async (_command, args) => {
        payload = await readFile(args[0]!, 'utf8')
        return { stdout: '', stderr: '' }
      },
      createRuntimeResolverStub()
    )
    await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'blank-html',
      format: 'html',
      outputPath: path.join(project.projectPath, 'exports/out/title.html'),
      scope: 'whole-project'
    })
    expect(payload).toContain(String.raw`title: "A \\<work\\> \\& \\*study\\* \"now\""`)
  })

  it('normalizes pandoc template errors with file and line information', async () => {
    const project = await createProject('thesis')
    const outputPath = path.join(project.projectPath, 'exports/out/thesis-preview.pdf')
    const exportService = new ExportService(
      new ProjectFileSystem(),
      async () => {
        const error = new Error('pandoc failed') as Error & { stderr?: string }
        error.stderr = 'Error at exports/templates/thesis/default.tex:27: Undefined control sequence'
        throw error
      },
      createRuntimeResolverStub()
    )

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'thesis-pdf',
      format: 'pdf',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(false)
    expect(response.log[0]).toContain('exports/templates/thesis/default.tex')
    expect(readUserError(response.log[0])?.params.line).toBe('27')
    expect(response.log[0]).toContain('Undefined control sequence')
  })

  it('normalizes latex errors that expose the failing line as l.<n>', async () => {
    const project = await createProject('thesis')
    const outputPath = path.join(project.projectPath, 'exports/out/thesis-preview.pdf')
    const exportService = new ExportService(
      new ProjectFileSystem(),
      async () => {
        const error = new Error('pandoc failed') as Error & { stderr?: string }
        error.stderr = [
          '! LaTeX Error: Missing \\begin{document}.',
          'exports/templates/thesis/default.tex',
          'l.41 \\maketitle'
        ].join('\n')
        throw error
      },
      createRuntimeResolverStub()
    )

    const response = await exportService.exportDocument({
      projectPath: project.projectPath,
      profileId: 'thesis-pdf',
      format: 'pdf',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(false)
    expect(response.log[0]).toContain('exports/templates/thesis/default.tex')
    expect(readUserError(response.log[0])?.params.line).toBe('41')
    expect(readUserError(response.log[0])?.params.detail).toContain('Missing \\begin{document}')
  })

  it('reports invalid export profiles in diagnostics', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const exportService = new ExportService(fileSystem)

    await fileSystem.writeJson(project.projectPath, 'exports/profiles/broken.json', {
      id: 'broken',
      schemaVersion: 1,
      label: 'Broken profile',
      format: 'pdf',
      engine: 'xelatex',
      include: {},
      template: 'exports/templates/missing.tex',
      output: {
        filenameFrom: 'project.title',
        directory: 'exports/out'
      }
    })

    const response = await exportService.listProfiles({
      projectPath: project.projectPath
    })

    expect(response.diagnostics.some((diagnostic) => diagnostic.profileId === 'broken')).toBe(true)
  })

  it('flags profiles whose format is not in the registry', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const exportService = new ExportService(fileSystem)

    await fileSystem.writeJson(project.projectPath, 'exports/profiles/unknown-format.json', {
      id: 'unknown-format',
      schemaVersion: 1,
      label: 'Unknown format profile',
      format: 'wordstar',
      include: {},
      output: {
        filenameFrom: 'project.title',
        directory: 'exports/out'
      }
    })

    const response = await exportService.listProfiles({
      projectPath: project.projectPath
    })

    const diagnostic = response.diagnostics.find((entry) => entry.profileId === 'unknown-format')
    expect(diagnostic).toBeDefined()
    expect(readUserError(diagnostic?.message ?? '')?.code).toBe('export-profile-invalid')
    expect(diagnostic?.message).toMatch(/format/)
  })

  it('flags profiles whose engine is not allowed for the chosen format', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const exportService = new ExportService(fileSystem)

    await fileSystem.writeJson(project.projectPath, 'exports/profiles/bad-engine.json', {
      id: 'bad-engine',
      schemaVersion: 1,
      label: 'Bad engine profile',
      format: 'docx',
      engine: 'xelatex',
      include: {},
      output: {
        filenameFrom: 'project.title',
        directory: 'exports/out'
      }
    })

    const response = await exportService.listProfiles({
      projectPath: project.projectPath
    })

    const diagnostic = response.diagnostics.find((entry) => entry.profileId === 'bad-engine')
    expect(diagnostic).toBeDefined()
    expect(readUserError(diagnostic?.message ?? '')?.code).toBe('export-profile-invalid')
    expect(diagnostic?.message).toMatch(/engine/)
  })

  async function addProfile(projectPath: string, id: string, fields: Record<string, unknown>): Promise<void> {
    await new ProjectFileSystem().writeJson(projectPath, `exports/profiles/${id}.json`, {
      id,
      schemaVersion: 1,
      label: id,
      include: {},
      output: { filenameFrom: 'project.title', directory: 'exports/out' },
      ...fields
    })
  }

  it('exports plain text through the template of the profile, in the file and in the preview', async () => {
    const project = await createProject('thesis')
    const fileSystem = new ProjectFileSystem()
    const template = 'exports/packs/letter.txt'
    await fileSystem.writeText(project.projectPath, template, '$pecie-institution$\n$body$')
    await addProfile(project.projectPath, 'letter-txt', { format: 'txt', template })
    const runs: Array<{ args: string[]; input: string }> = []
    const exportService = new ExportService(
      fileSystem,
      async (_file, args) => {
        runs.push({ args, input: await readFile(args[0], 'utf8') })
        await writeFile(args[args.indexOf('-o') + 1], `from the template ${runs.length}`, 'utf8')
        return {}
      },
      createRuntimeResolverStub()
    )

    const outputPath = path.join(project.projectPath, 'exports/out/letter.txt')
    const request = { projectPath: project.projectPath, profileId: 'letter-txt', scope: 'whole-project' as const }
    const response = await exportService.exportDocument({ ...request, format: 'txt', outputPath })

    expect(response.success).toBe(true)
    expect(await readFile(outputPath, 'utf8')).toBe('from the template 1')
    expect(runs[0].args).toEqual(
      expect.arrayContaining(['-t', 'plain', '--wrap=preserve', '--template', path.join(project.projectPath, template)])
    )
    expect(runs[0].input).toContain('pecie-document-kind: "thesis"')
    expect(runs[0].input).toMatch(/pecie-date: "\d{1,2} \p{L}+ \d{4}"/u)

    // The template may have changed since the last preview, so the text is never taken from the cache.
    expect((await exportService.renderPreview(request, 'performance')).previewText).toBe('from the template 2')
    expect((await exportService.renderPreview(request, 'performance')).previewText).toBe('from the template 3')
  })

  it('lays out the PDF with the page masters of a pack, filled in with the project', async () => {
    const project = await createProject('thesis')
    const fileSystem = new ProjectFileSystem()
    const pageLayout = 'exports/packs/pages/pack.json'
    const pack = {
      format: 'pecie-template-pack',
      formatVersion: 1,
      id: 'org.example.pages',
      version: '1.0.0',
      title: 'Pages',
      publisher: { name: 'Example' },
      license: 'MIT',
      compatibility: { pecie: '>=0.2.15' },
      assets: [{ path: 'logo.svg', kind: 'brand-asset', sha256: '0'.repeat(64), size: 6 }],
      bindings: [{ id: 'kind', source: 'project.documentKind' }],
      pageMasters: [
        {
          id: 'cover',
          role: 'cover',
          size: { width: 210, height: 297 },
          margins: { top: 0, right: 0, bottom: 0, left: 0 },
          zones: [
            {
              id: 'zone',
              layout: 'stack',
              frame: { x: 10, y: 10, width: 50, height: 50 },
              blocks: [
                { id: 'logo', kind: 'logo', assetPath: 'logo.svg' },
                { id: 'kind', kind: 'metadata', binding: 'kind' }
              ]
            }
          ]
        }
      ]
    }
    await fileSystem.writeJson(project.projectPath, pageLayout, pack)
    await addProfile(project.projectPath, 'pages', { format: 'pdf', engine: 'weasyprint', pageLayout, toc: true })
    const runs: Array<{ args: string[]; css: string; template: string }> = []
    const exportService = new ExportService(
      fileSystem,
      async (_file, args) => {
        runs.push({
          args,
          // The stylesheet of the layout comes before the last, which only sets the widths of the fonts.
          css: await readFile(args.filter((_arg, index) => args[index - 1] === '--css').at(-2) ?? '', 'utf8'),
          template: await readFile(args[args.indexOf('--template') + 1], 'utf8')
        })
        return {}
      },
      createRuntimeResolverStub()
    )
    const request = {
      projectPath: project.projectPath,
      profileId: 'pages',
      format: 'pdf' as const,
      outputPath: path.join(project.projectPath, 'exports/out/pages.pdf'),
      scope: 'whole-project' as const
    }

    // Every image has to be there: WeasyPrint would leave it out without a word.
    expect((await exportService.exportDocument(request)).success).toBe(false)
    expect(runs).toEqual([])

    await fileSystem.writeText(project.projectPath, 'exports/packs/pages/logo.svg', '<svg/>')
    expect((await exportService.exportDocument(request)).success).toBe(true)
    expect(runs[0].args).toEqual(expect.arrayContaining(['--section-divs', '--toc', '--standalone']))
    expect(runs[0].css).toContain('@page pecie-cover:right')
    expect(runs[0].template).toMatch(/>(Tesi|Thesis)</)
    expect(runs[0].template).toContain('exports/packs/pages/logo.svg')
  })

  it('keeps writing plain text without pandoc when the profile has no template', async () => {
    const project = await createProject('blank')
    await addProfile(project.projectPath, 'plain-txt', { format: 'txt' })
    const outputPath = path.join(project.projectPath, 'exports/out/plain.txt')
    const response = await new ExportService(
      new ProjectFileSystem(),
      async () => {
        throw new Error('pandoc must not run')
      },
      createRuntimeResolverStub()
    ).exportDocument({
      projectPath: project.projectPath,
      profileId: 'plain-txt',
      format: 'txt',
      outputPath,
      scope: 'whole-project'
    })

    expect(response.success).toBe(true)
    expect(await readFile(outputPath, 'utf8')).toMatch(/^blank demo\n\n/)
  })

  it('gives template metadata only to profiles with a template or a theme', async () => {
    const project = await createProject('thesis')
    await addProfile(project.projectPath, 'bare-docx', { format: 'docx' })
    let input = ''
    await new ExportService(
      new ProjectFileSystem(),
      async (_file, args) => {
        input = await readFile(args[0], 'utf8')
        return {}
      },
      createRuntimeResolverStub()
    ).exportDocument({
      projectPath: project.projectPath,
      profileId: 'bare-docx',
      format: 'docx',
      outputPath: path.join(project.projectPath, 'exports/out/bare.docx'),
      scope: 'whole-project'
    })

    expect(input).toContain('pecie-authors:')
    expect(input).not.toMatch(/pecie-(subtitle|date|institution|document-kind)/)
  })

  it('flags a reference document that is missing or is not a real docx file', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    await fileSystem.writeText(project.projectPath, 'exports/themes/fake.docx', 'only text')
    await fileSystem.writeText(project.projectPath, 'exports/themes/paper.docx', 'PK\u0003\u0004')
    await addProfile(project.projectPath, 'missing-docx', { format: 'docx', theme: 'exports/themes/none.docx' })
    await addProfile(project.projectPath, 'fake-docx', { format: 'docx', theme: 'exports/themes/fake.docx' })
    await addProfile(project.projectPath, 'paper-docx', { format: 'docx', theme: 'exports/themes/paper.docx' })

    const { profiles, diagnostics } = await new ExportService(fileSystem).listProfiles({
      projectPath: project.projectPath
    })

    expect(diagnostics.map((entry) => entry.profileId).sort()).toEqual(['fake-docx', 'missing-docx'])
    expect(diagnostics.map((entry) => readUserError(entry.message)?.code)).toEqual([
      'export-profile-invalid',
      'export-profile-invalid'
    ])
    expect(profiles.map((profile) => profile.id)).toContain('paper-docx')
  })

  it('flags profiles whose template file is missing', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const exportService = new ExportService(fileSystem)

    await fileSystem.writeJson(project.projectPath, 'exports/profiles/missing-template.json', {
      id: 'missing-template',
      schemaVersion: 1,
      label: 'Missing template profile',
      format: 'pdf',
      engine: 'xelatex',
      template: 'exports/templates/does-not-exist.tex',
      include: {},
      output: {
        filenameFrom: 'project.title',
        directory: 'exports/out'
      }
    })

    const response = await exportService.listProfiles({
      projectPath: project.projectPath
    })

    const diagnostic = response.diagnostics.find((entry) => entry.profileId === 'missing-template')
    expect(diagnostic).toBeDefined()
    expect(readUserError(diagnostic?.message ?? '')?.code).toBe('export-profile-invalid')
    expect(diagnostic?.message).toMatch(/template/)
  })

  it('flags profiles whose theme JSON is malformed', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const exportService = new ExportService(fileSystem)

    await fileSystem.writeText(
      project.projectPath,
      'exports/themes/broken-theme.json',
      '{ this is not valid json'
    )
    await fileSystem.writeJson(project.projectPath, 'exports/profiles/broken-theme.json', {
      id: 'broken-theme',
      schemaVersion: 1,
      label: 'Broken theme profile',
      format: 'pdf',
      engine: 'xelatex',
      theme: 'exports/themes/broken-theme.json',
      include: {},
      output: {
        filenameFrom: 'project.title',
        directory: 'exports/out'
      }
    })

    const response = await exportService.listProfiles({
      projectPath: project.projectPath
    })

    const diagnostic = response.diagnostics.find((entry) => entry.profileId === 'broken-theme')
    expect(diagnostic).toBeDefined()
    expect(readUserError(diagnostic?.message ?? '')?.code).toBe('export-profile-invalid')
    expect(diagnostic?.message).toMatch(/theme JSON/)
  })

  it('flags profiles whose citation profile cannot be resolved', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const exportService = new ExportService(fileSystem)

    await fileSystem.writeJson(project.projectPath, 'exports/profiles/missing-citation.json', {
      id: 'missing-citation',
      schemaVersion: 1,
      label: 'Missing citation profile',
      format: 'pdf',
      engine: 'xelatex',
      citationProfile: 'thesis-not-installed',
      include: {},
      output: {
        filenameFrom: 'project.title',
        directory: 'exports/out'
      }
    })

    const response = await exportService.listProfiles({
      projectPath: project.projectPath
    })

    const diagnostic = response.diagnostics.find((entry) => entry.profileId === 'missing-citation')
    expect(diagnostic).toBeDefined()
    expect(readUserError(diagnostic?.message ?? '')?.code).toBe('citation-profile-invalid')
  })

  it('flags profiles with a future schemaVersion as missing migration', async () => {
    const project = await createProject('blank')
    const fileSystem = new ProjectFileSystem()
    const exportService = new ExportService(fileSystem)

    await fileSystem.writeJson(project.projectPath, 'exports/profiles/from-the-future.json', {
      id: 'from-the-future',
      schemaVersion: 2,
      label: 'Future profile',
      format: 'pdf',
      engine: 'xelatex',
      include: {},
      output: {
        filenameFrom: 'project.title',
        directory: 'exports/out'
      }
    })

    const response = await exportService.listProfiles({
      projectPath: project.projectPath
    })

    const diagnostic = response.diagnostics.find((entry) => entry.profileId === 'from-the-future')
    expect(diagnostic).toBeDefined()
    expect(readUserError(diagnostic?.message ?? '')?.code).toBe('export-profile-invalid')
    expect(diagnostic?.message).toMatch(/no migration 2->3/)
  })
})
