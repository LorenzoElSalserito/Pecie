import { realpathSync } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

import type { AssistantLaunch } from '@pecie/schemas'

import { assistantDirectory } from './changes'

const SERVER_FILE = 'pecie-mcp.cjs'

export type AssistantServerOptions = {
  /** The server file shipped with the app. */
  source: string
  dataDirectory: string
  execPath: string
  /** Path of the AppImage the app runs from, when it does. */
  appImage?: string
  /** What only an app run from its sources tells the server, as the tests do. */
  testEnvironment?: Record<string, string>
}

/**
 * Puts this version's server in a folder that never moves and returns its path: an AppImage is
 * mounted somewhere else at every start, and an assistant keeps the path it was given.
 */
export async function installAssistantServer({ source, dataDirectory }: AssistantServerOptions): Promise<string> {
  const target = path.join(assistantDirectory(dataDirectory), SERVER_FILE)
  const server = await readFile(source)
  const installed = await readFile(target).catch(() => null)
  if (installed?.equals(server)) return target
  await mkdir(path.dirname(target), { recursive: true })
  // Through a second file: an assistant starting the server now never reads half of it.
  const temporary = `${target}.${process.pid}.tmp`
  await writeFile(temporary, server)
  await rename(temporary, target)
  return target
}

/**
 * The AppImage this very program runs from. A program started by another AppImage inherits its
 * variables: they count only when the program is inside the folder they name.
 */
export function ownAppImage({ env, execPath }: { env: NodeJS.ProcessEnv; execPath: string }): string | undefined {
  if (!env.APPDIR) return undefined
  let folder = env.APPDIR
  try {
    // The temporary folder may be a link; the program's own path never holds one.
    folder = realpathSync(folder)
  } catch {
    // The folder of another program, already closed.
  }
  return execPath.startsWith(`${folder}/`) ? env.APPIMAGE : undefined
}

/** How an assistant starts the server for one project: Pecie's own executable, in Node mode. */
export async function assistantLaunch(options: AssistantServerOptions, projectPath: string): Promise<AssistantLaunch> {
  const args = [await installAssistantServer(options), '--project', projectPath]
  // Where the kernel limits user namespaces, the launcher of an AppImage puts this flag first unless it is
  // already there, and Electron in Node mode refuses it. After the server file it is one of its arguments.
  if (options.appImage) args.push('--no-sandbox')
  return {
    command: options.appImage ?? options.execPath,
    args,
    env: { ELECTRON_RUN_AS_NODE: '1', PECIE_DATA_DIR: options.dataDirectory, ...options.testEnvironment },
    platform: process.platform
  }
}
