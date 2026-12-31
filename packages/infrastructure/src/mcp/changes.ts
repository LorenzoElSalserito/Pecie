import { closeSync, mkdirSync, openSync, readSync, statSync, watch, writeFileSync } from 'node:fs'
import { appendFile } from 'node:fs/promises'
import path from 'node:path'

import type { ProjectChangedEvent } from '@pecie/schemas'

const CHANGES_FILE = 'changes.jsonl'

/** Where the server and the app meet: the server file and the list of its changes. */
export const assistantDirectory = (dataDirectory: string): string => path.join(dataDirectory, 'mcp')

/** Tells the open app, if there is one, what an assistant changed. */
export async function announceChange(dataDirectory: string, change: ProjectChangedEvent): Promise<void> {
  await appendFile(path.join(assistantDirectory(dataDirectory), CHANGES_FILE), `${JSON.stringify(change)}\n`, 'utf8')
}

function readChange(line: string): ProjectChangedEvent | undefined {
  try {
    const { projectPath, documentIds, textChanged } = JSON.parse(line) as Partial<ProjectChangedEvent>
    if (typeof projectPath !== 'string' || !Array.isArray(documentIds)) return undefined
    return { projectPath, documentIds: documentIds.filter((id) => typeof id === 'string'), textChanged: textChanged === true }
  } catch {
    return undefined
  }
}

/** Follows the changes made from now on. Returns the function that stops. */
export function followChanges(dataDirectory: string, onChange: (change: ProjectChangedEvent) => void): () => void {
  const folder = assistantDirectory(dataDirectory)
  const file = path.join(folder, CHANGES_FILE)
  mkdirSync(folder, { recursive: true })
  // What was changed while Pecie was closed is read with the project itself.
  writeFileSync(file, '')
  let position = 0
  let rest = ''

  const read = (): void => {
    const size = statSync(file, { throwIfNoEntry: false })?.size ?? 0
    // Shorter than what was read: another window of Pecie started and emptied it.
    if (size < position) {
      position = 0
      rest = ''
    }
    if (size === position) return
    const added = Buffer.alloc(size - position)
    const handle = openSync(file, 'r')
    try {
      position += readSync(handle, added, 0, added.length, position)
    } finally {
      closeSync(handle)
    }
    const lines = (rest + added.toString('utf8')).split('\n')
    rest = lines.pop() ?? ''
    for (const line of lines) {
      const change = readChange(line)
      if (change) onChange(change)
    }
  }

  const watcher = watch(folder, (_event, name) => {
    if (name === CHANGES_FILE) read()
  })
  // Without it the app only misses the news: the text on the disk stays right.
  watcher.on('error', () => watcher.close())
  return () => watcher.close()
}
