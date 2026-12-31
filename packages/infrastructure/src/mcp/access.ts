import { mkdir, readFile, realpath, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { AssistantAccess } from '@pecie/schemas'

const ACCESS_FILE = 'assistants.json'
const MAX_SHARED = 64

type SharedProject = { projectPath: string; access: AssistantAccess }

const isShared = (value: unknown): value is SharedProject => {
  const { projectPath, access } = (value ?? {}) as Partial<SharedProject>
  return typeof projectPath === 'string' && (access === 'read' || access === 'write')
}

/**
 * The projects this computer lets AI assistants use; none until the person says so. In a file of its
 * own: the settings window saves its whole copy of the settings, and could give back an access that
 * was taken away meanwhile. Anything unreadable means nothing is shared.
 */
export class AssistantAccessStore {
  private changing: Promise<unknown> = Promise.resolve()

  public constructor(private readonly dataDirectory: string) {}

  public async list(): Promise<SharedProject[]> {
    try {
      const file = JSON.parse(await readFile(path.join(this.dataDirectory, ACCESS_FILE), 'utf8')) as { projects?: unknown }
      return Array.isArray(file.projects) ? file.projects.filter(isShared) : []
    } catch {
      return []
    }
  }

  public set(projectPath: string, access: AssistantAccess | 'off'): Promise<void> {
    const change = this.changing.then(async () => {
      const others = (await this.list()).filter((project) => project.projectPath !== projectPath)
      const projects = access === 'off' ? others : [{ projectPath, access }, ...others].slice(0, MAX_SHARED)
      const target = path.join(this.dataDirectory, ACCESS_FILE)
      await mkdir(this.dataDirectory, { recursive: true })
      await writeFile(`${target}.tmp`, JSON.stringify({ version: 1, projects }, null, 2), 'utf8')
      await rename(`${target}.tmp`, target)
    })
    this.changing = change.catch(() => undefined)
    return change
  }

  /** The shared project whose real path is `projectRoot`, as the app calls it. */
  public async find(projectRoot: string): Promise<SharedProject | undefined> {
    for (const project of await this.list()) {
      if ((await realpath(project.projectPath).catch(() => null)) === projectRoot) return project
    }
    return undefined
  }
}
