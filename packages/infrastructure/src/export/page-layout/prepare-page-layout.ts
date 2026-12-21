import { access, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { validatePackManifest, type BindingSource, type TemplatePackManifest } from '@pecie/pack-contract'
import type { ExportProfile, ProjectContributor, ProjectMetadata } from '@pecie/schemas'

import type { ProjectFileSystem } from '../../fs/project-file-system'
import { longDate } from '../../project/export-template-metadata'
import { compilePageLayout } from './compile-page-layout'
import { pageLayoutLabels } from './page-layout-text'

/** Reads the page masters a profile asks for, with every file they show. Throws when something is wrong or missing. */
export async function readPageLayoutManifest(
  fileSystem: ProjectFileSystem,
  projectPath: string,
  manifestPath: string
): Promise<TemplatePackManifest> {
  const parsed: unknown = await fileSystem.readJson(projectPath, manifestPath)
  const issue = validatePackManifest(parsed)[0]
  if (issue) throw new Error(`${issue.code} ${issue.path}`)
  const manifest = parsed as TemplatePackManifest
  if (!manifest.pageMasters?.length) throw new Error('No page masters.')
  await Promise.all(
    pageLayoutFiles(manifest).map((file) =>
      access(fileSystem.resolveProjectPath(projectPath, path.posix.join(path.posix.dirname(manifestPath), file)))
    )
  )
  return manifest
}

/** Files of a pack its page masters need: the images they show and the fonts that may be embedded. */
export function pageLayoutFiles(manifest: TemplatePackManifest): string[] {
  const images = (manifest.pageMasters ?? []).flatMap((master) =>
    master.zones.flatMap((zone) => zone.blocks.flatMap((block) => block.assetPath ?? []))
  )
  const fonts = (manifest.fonts ?? []).filter((font) => font.embeddingAllowed).map((font) => font.path)
  return [...new Set([...images, ...fonts])]
}

export async function preparePageLayout(input: {
  fileSystem: ProjectFileSystem
  projectPath: string
  manifestPath: string
  profile: ExportProfile
  project: ProjectMetadata
  authors: ProjectContributor[]
  documentTitles: string[]
  date: Date
  /** Where to write the stylesheet and the template. */
  directory: string
}): Promise<{ cssPath: string; templatePath: string; toc: boolean; bibliographyTitle?: string }> {
  const { fileSystem, projectPath, manifestPath, project, profile } = input
  const manifest = await readPageLayoutManifest(fileSystem, projectPath, manifestPath)
  const packDirectory = path.posix.dirname(manifestPath)
  const { css, template, toc, bibliographyTitle } = compilePageLayout({
    manifest,
    fields: projectFields(project, input.authors, input.documentTitles, input.date),
    documentKind: project.documentKind,
    toc: profile.toc,
    pageNumbering: profile.pageNumbering,
    assetUrl: (file) =>
      pathToFileURL(fileSystem.resolveProjectPath(projectPath, path.posix.join(packDirectory, file))).href
  })
  const cssPath = path.join(input.directory, 'pecie-page-layout.css')
  const templatePath = path.join(input.directory, 'pecie-page-layout.html')
  await Promise.all([writeFile(cssPath, css, 'utf8'), writeFile(templatePath, template, 'utf8')])
  return { cssPath, templatePath, toc, bibliographyTitle }
}

function projectFields(
  project: ProjectMetadata,
  authors: ProjectContributor[],
  documentTitles: string[],
  date: Date
): Record<BindingSource, string> {
  const labels = pageLayoutLabels(project.defaultLanguage)
  const each = (value: (author: ProjectContributor) => string | undefined): string =>
    [...new Set(authors.map(value).filter(Boolean))].join(', ')
  return {
    'project.title': project.title,
    'project.subtitle': project.subtitle ?? '',
    'project.language': project.defaultLanguage,
    'project.documentKind': project.documentKind === 'blank' ? '' : labels.documentKinds[project.documentKind],
    'author.name': each((author) => author.name),
    'author.role': each((author) => labels.roles[author.role]),
    'author.institution': each((author) => author.institutionName) || (project.institution?.name ?? ''),
    'author.department': each((author) => author.department) || (project.institution?.department ?? ''),
    'document.title': documentTitles.length === 1 ? (documentTitles[0] ?? '') : project.title,
    'document.date': longDate(date, project.defaultLanguage)
  }
}
