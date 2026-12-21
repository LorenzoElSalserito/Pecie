import { defaultExportProfileAssets, getDefaultExportProfiles, projectTemplates, type ProjectTemplateId } from '@pecie/domain'

import type { ProjectFileSystem } from '../fs/project-file-system'

export const EXPORT_PROFILES_DIRECTORY = 'exports/profiles'

/**
 * Writes the template's default export profiles and their shared assets into the project, leaving
 * every file that already exists untouched. Unknown templates get nothing.
 */
export async function ensureDefaultExportProfiles(
  fileSystem: ProjectFileSystem,
  projectPath: string,
  templateId: ProjectTemplateId
): Promise<void> {
  if (!(templateId in projectTemplates)) {
    return
  }

  for (const profile of getDefaultExportProfiles(templateId)) {
    const profilePath = `${EXPORT_PROFILES_DIRECTORY}/${profile.id}.json`
    const exists = await fileSystem
      .readJson(projectPath, profilePath)
      .then(() => true)
      .catch(() => false)
    if (!exists) {
      await fileSystem.writeJson(projectPath, profilePath, profile)
    }
  }

  for (const [assetPath, content] of Object.entries(defaultExportProfileAssets)) {
    const exists = await fileSystem
      .readText(projectPath, assetPath)
      .then(() => true)
      .catch(() => false)
    if (!exists) {
      await fileSystem.writeText(projectPath, assetPath, content)
    }
  }
}
