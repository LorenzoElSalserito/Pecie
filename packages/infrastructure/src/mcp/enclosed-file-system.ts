import { lstatSync, realpathSync } from 'node:fs'
import path from 'node:path'

import { ProjectFileSystem } from '../fs/project-file-system'

/**
 * The files of a project for the server of the assistants. In a project a link can lead anywhere on
 * the disk: the person who opens it in Pecie may want that, an assistant must not read or write there.
 */
export class EnclosedProjectFileSystem extends ProjectFileSystem {
  public override resolveProjectPath(projectPath: string, relativePath: string): string {
    const target = super.resolveProjectPath(projectPath, relativePath)
    const root = realpathSync(projectPath)
    let existing = target
    while (existing !== projectPath && !lstatSync(existing, { throwIfNoEntry: false })) existing = path.dirname(existing)
    // Throws for a link to nothing: writing through it would create the file it names.
    const real = realpathSync(existing)
    if (real !== root && !real.startsWith(`${root}${path.sep}`)) throw new Error(`Outside the project through a link: ${relativePath}`)
    return target
  }
}
