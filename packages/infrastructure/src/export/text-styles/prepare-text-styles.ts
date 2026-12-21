import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { textStyleCss, textStylesUsedIn } from '@pecie/domain'
import type { ExportProfile } from '@pecie/schemas'

import type { ProjectFileSystem } from '../../fs/project-file-system'
import { referenceDocument, toExportProfileFilename } from '../../project/export-arg-builder'
import { readProjectTextStyles } from './project-text-styles'
import { addStylesToReference } from './reference-styles'
import { documentStyleFilter, htmlStyleFilter, latexStyleFilter, rtfStyleFilter } from './text-style-filter'

/** The files Pandoc needs to show the named styles a document uses, each only for the formats that read it. */
export type TextStyleFiles = {
  /** Read by WeasyPrint before the theme, so the theme can change what it says. */
  cssPath?: string
  headerPath?: string
  filterPath?: string
  referencePath?: string
}

export async function prepareTextStyles(input: {
  fileSystem: ProjectFileSystem
  projectPath: string
  profile: ExportProfile
  markdown: string
  /** Where to write the files. */
  directory: string
  /** Writes Pandoc's own reference document to a file. */
  writeDefaultReference: (format: 'docx' | 'odt', file: string) => Promise<void>
}): Promise<TextStyleFiles> {
  const { fileSystem, projectPath, profile, directory } = input
  const { format } = profile
  const project = await readProjectTextStyles(fileSystem, projectPath, toExportProfileFilename(profile.id))
  const styles = textStylesUsedIn(input.markdown, project.styles)
  if (styles.length === 0) return {}

  const write = async (name: string, contents: string): Promise<string> => {
    const file = path.join(directory, name)
    await writeFile(file, contents, 'utf8')
    return file
  }

  if (format === 'docx' || format === 'odt') {
    const own = referenceDocument(profile)
    const referencePath = path.join(directory, `pecie-reference.${format}`)
    if (!own) await input.writeDefaultReference(format, referencePath)
    const { reference, names } = addStylesToReference(
      format,
      await readFile(own ? fileSystem.resolveProjectPath(projectPath, own) : referencePath),
      styles
    )
    await writeFile(referencePath, reference)
    return { referencePath, filterPath: await write('pecie-styles.lua', documentStyleFilter(styles, names)) }
  }
  if (format === 'rtf') return { filterPath: await write('pecie-styles.lua', rtfStyleFilter(styles)) }
  if (format === 'latex' || (format === 'pdf' && profile.engine !== 'weasyprint'))
    return { filterPath: await write('pecie-styles.lua', latexStyleFilter(styles)) }
  if (format === 'pdf') return { cssPath: await write('pecie-styles.css', `${project.fontFaces}${textStyleCss(styles)}`) }
  // Web pages and e-books travel without the pack, so its fonts are only named.
  if (format === 'html') {
    // A template of the profile may have no place for more styles in its head; then they go with the text.
    return profile.template
      ? { filterPath: await write('pecie-styles.lua', htmlStyleFilter(textStyleCss(styles))) }
      : { headerPath: await write('pecie-styles.html', `<style>\n${textStyleCss(styles)}</style>\n`) }
  }
  if (format === 'epub') return { headerPath: await write('pecie-styles.html', `<style>\n${textStyleCss(styles).replace(/>/g, '&gt;')}</style>\n`) }
  return {}
}
