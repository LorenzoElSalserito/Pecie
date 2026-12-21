import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { PACK_MANIFEST_PATH, validatePackManifest, type PackFont, type TemplatePackManifest } from '@pecie/pack-contract'
import type { ProjectTextStyle } from '@pecie/schemas'

import type { ProjectFileSystem } from '../../fs/project-file-system'

export const PROJECT_PACKS_DIRECTORY = 'exports/packs'

/** Files of a pack its text styles need: the fonts that may be embedded. */
export function textStyleFiles(manifest: TemplatePackManifest): string[] {
  return embeddableFonts(manifest).map((font) => font.path)
}

function embeddableFonts(manifest: TemplatePackManifest): PackFont[] {
  const named = new Set((manifest.textStyles ?? []).map((style) => style.look?.fontFamily))
  return (manifest.fonts ?? []).filter((font) => font.embeddingAllowed && named.has(font.family))
}

export type ProjectTextStyles = {
  styles: ProjectTextStyle[]
  /** `@font-face` rules for the fonts the packs bring. */
  fontFaces: string
}

/**
 * The text styles of the packs added to a project. When two packs use the same id, the pack an export profile comes
 * from is heard first, then the others in order of id.
 */
export async function readProjectTextStyles(
  fileSystem: ProjectFileSystem,
  projectPath: string,
  profileFile?: string
): Promise<ProjectTextStyles> {
  const directories = await fileSystem.listEntries(projectPath, PROJECT_PACKS_DIRECTORY).catch(() => [])
  const packs: { manifest: TemplatePackManifest; directory: string; own: boolean }[] = []
  for (const name of directories.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()) {
    const directory = `${PROJECT_PACKS_DIRECTORY}/${name}`
    try {
      const manifest = await fileSystem.readJson<TemplatePackManifest>(projectPath, `${directory}/${PACK_MANIFEST_PATH}`)
      if (validatePackManifest(manifest).length > 0) continue
      const record = await fileSystem
        .readJson<{ profileFiles?: string[] }>(projectPath, `${directory}/pack-record.json`)
        .catch(() => undefined)
      packs.push({ manifest, directory, own: profileFile !== undefined && Boolean(record?.profileFiles?.includes(profileFile)) })
    } catch {
      // A pack whose profiles need nothing else leaves no manifest in the project.
    }
  }
  packs.sort((left, right) => Number(right.own) - Number(left.own))

  const styles = new Map<string, ProjectTextStyle>()
  const fontFaces: string[] = []
  for (const { manifest, directory } of packs) {
    for (const { id, name, kind, look = {}, next } of manifest.textStyles ?? []) {
      if (!styles.has(id)) styles.set(id, { id, name, kind, look, ...(next ? { next } : {}), packTitle: manifest.title })
    }
    for (const font of embeddableFonts(manifest)) {
      const url = pathToFileURL(fileSystem.resolveProjectPath(projectPath, path.posix.join(directory, font.path))).href
      fontFaces.push(
        `@font-face { font-family: '${font.family.replace(/[\\']/g, '\\$&')}'; font-weight: ${font.weight ?? 400}; font-style: ${font.italic ? 'italic' : 'normal'}; src: url('${url.replace(/'/g, '%27')}'); }\n`
      )
    }
  }
  return { styles: [...styles.values()], fontFaces: fontFaces.join('') }
}
