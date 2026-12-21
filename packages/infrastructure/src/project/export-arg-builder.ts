import path from 'node:path'

import { UserFacingError } from '@pecie/schemas'
import {
  type CitationProfile,
  type ExportFormat,
  type ExportProfile,
  validateCitationProfile
} from '@pecie/schemas'

import { ProjectFileSystem } from '../fs/project-file-system'

export const exportFormats = {
  pdf: { pandocTo: 'pdf', engines: ['xelatex', 'pdflatex', 'lualatex', 'weasyprint'] },
  docx: { pandocTo: 'docx', engines: [] },
  odt: { pandocTo: 'odt', engines: [] },
  rtf: { pandocTo: 'rtf', engines: [] },
  epub: { pandocTo: 'epub3', engines: [] },
  html: { pandocTo: 'html5', engines: [] },
  latex: { pandocTo: 'latex', engines: [] },
  jats: { pandocTo: 'jats', engines: [] },
  tei: { pandocTo: 'tei', engines: [] },
  md: { pandocTo: 'gfm', engines: [] },
  txt: { pandocTo: 'plain', engines: [] }
} as const satisfies Record<ExportFormat, { pandocTo: string; engines: readonly string[] }>

const FORMATS_INFERRED_FROM_OUTPUT_EXTENSION: ReadonlySet<ExportFormat> = new Set(['pdf', 'docx', 'odt', 'rtf'])

/** Formats Pandoc writes as a fragment unless it is asked for a whole document. */
const WHOLE_DOCUMENT_FORMATS: ReadonlySet<ExportFormat> = new Set(['rtf', 'html', 'latex', 'jats', 'tei'])

export function toExportProfileFilename(profileId: string): string {
  const normalized = profileId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${normalized || 'profile'}.json`
}

export async function readCitationProfile(
  fileSystem: ProjectFileSystem,
  projectPath: string,
  citationProfileId: string
): Promise<CitationProfile> {
  const sourcePath = `citations/profiles/${toExportProfileFilename(citationProfileId)}`
  try {
    return validateCitationProfile(await fileSystem.readJson(projectPath, sourcePath))
  } catch {
    throw new UserFacingError('citation-profile-invalid', {}, sourcePath)
  }
}

export async function resolveCitationPandocArgs(
  fileSystem: ProjectFileSystem,
  projectPath: string,
  citationProfileId?: string
): Promise<string[]> {
  const normalizedId = citationProfileId?.trim()
  if (!normalizedId) {
    return []
  }

  const profile = await readCitationProfile(fileSystem, projectPath, normalizedId)
  const args = ['--citeproc']

  for (const bibliographySource of profile.bibliographySources) {
    args.push('--bibliography', fileSystem.resolveProjectPath(projectPath, bibliographySource))
  }

  const cslPath = fileSystem.resolveProjectPath(projectPath, profile.citationStyle)
  const rawCsl = await fileSystem.readText(projectPath, profile.citationStyle).catch(() => '')
  if (rawCsl.trim().length > 0) {
    args.push('--csl', cslPath)
  }

  args.push('-M', `link-citations=${profile.linkCitations ? 'true' : 'false'}`)
  if (profile.suppressBibliography) {
    args.push('-M', 'suppress-bibliography=true')
  }

  return args
}

/** The theme of a DOCX or ODT profile when it is a document of the same format: the export takes its page and styles. */
export function referenceDocument(profile: Pick<ExportProfile, 'format' | 'theme'>): string | undefined {
  const isReference =
    (profile.format === 'docx' || profile.format === 'odt') &&
    path.extname(profile.theme ?? '').toLowerCase() === `.${profile.format}`
  return isReference ? profile.theme : undefined
}

export interface BuildPandocArgsInput {
  fileSystem: ProjectFileSystem
  projectPath: string
  inputPath: string
  outputPath: string
  profile: ExportProfile
  citationProfileOverride?: string
  pdfEngineExecutablePath?: string
  /** Stylesheet with the bundled typefaces, read by WeasyPrint before the theme. */
  fontCssPath?: string
  /** Stylesheet that gives variable fonts their widths, read by WeasyPrint after every other. */
  fontWidthsCssPath?: string
  /** Files made from the page masters of a pack. */
  pageLayout?: { cssPath: string; templatePath: string; toc: boolean; bibliographyTitle?: string }
  /** Files made from the named text styles the document uses. */
  textStyles?: { cssPath?: string; headerPath?: string; filterPath?: string; referencePath?: string }
}

export async function buildPandocArgs(input: BuildPandocArgsInput): Promise<string[]> {
  const { fileSystem, projectPath, inputPath, outputPath, profile, citationProfileOverride, pdfEngineExecutablePath, fontCssPath, fontWidthsCssPath, pageLayout, textStyles = {} } = input
  const formatConfig = exportFormats[profile.format]
  const args = [inputPath, '-f', 'markdown+citations', '-o', outputPath]

  if (!FORMATS_INFERRED_FROM_OUTPUT_EXTENSION.has(profile.format)) {
    args.push('-t', formatConfig.pandocTo)
  }

  if (WHOLE_DOCUMENT_FORMATS.has(profile.format)) {
    // Without it Pandoc writes only the content: no title, author, language or encoding, and an RTF file opens as a
    // page of codes. A template of the profile still takes the place of Pandoc's own.
    args.push('--standalone')
  }

  if (profile.engine) {
    args.push(`--pdf-engine=${pdfEngineExecutablePath ?? profile.engine}`)
  }

  if (profile.engine === 'weasyprint') {
    args.push('--standalone')
    if (fontCssPath) {
      args.push('--css', fontCssPath)
    }
    if (textStyles.cssPath) {
      args.push('--css', textStyles.cssPath)
    }
    if (profile.theme) {
      args.push('--css', fileSystem.resolveProjectPath(projectPath, profile.theme))
    }
  }

  if (pageLayout) {
    // After the theme, so that the pages of the layout win over the ones a theme sets.
    args.push('--css', pageLayout.cssPath, '--template', pageLayout.templatePath, '--section-divs')
    if (pageLayout.bibliographyTitle) {
      args.push('-M', `reference-section-title=${pageLayout.bibliographyTitle}`)
    }
  }

  if (fontWidthsCssPath) {
    args.push('--css', fontWidthsCssPath)
  }

  const reference = referenceDocument(profile)
  if (textStyles.referencePath) {
    args.push('--reference-doc', textStyles.referencePath)
  } else if (reference) {
    args.push('--reference-doc', fileSystem.resolveProjectPath(projectPath, reference))
  }
  if (textStyles.filterPath) {
    args.push('--lua-filter', textStyles.filterPath)
  }
  if (textStyles.headerPath) {
    args.push('--include-in-header', textStyles.headerPath)
  }

  if (profile.format === 'txt') {
    // Lines stay as written, as in plain text without a template.
    args.push('--wrap=preserve')
  }

  if (profile.template) {
    args.push('--template', fileSystem.resolveProjectPath(projectPath, profile.template))
  }

  if (pageLayout ? pageLayout.toc : profile.toc) {
    args.push('--toc')
  }

  if (profile.pageNumbering) {
    args.push('-M', `pecie-page-numbering=${profile.pageNumbering}`)
  }

  args.push(
    ...(await resolveCitationPandocArgs(
      fileSystem,
      projectPath,
      citationProfileOverride?.trim() || profile.citationProfile
    ))
  )

  return args
}
