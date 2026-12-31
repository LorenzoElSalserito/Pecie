import { flushSync } from 'react-dom'

import type { DocumentRecord } from '@pecie/schemas'

/** Saves the text still waiting for its autosave, after the save already running if any. False when it could not. */
export type SavePendingText = () => Promise<boolean>
/** Takes in a page that a command has just written on the disk. Projects born from one template share the ids of their pages. */
export type TakeWrittenPage = (document: DocumentRecord, projectPath: string) => void

interface Place {
  save: SavePendingText
  take: TakeWrittenPage
}

const places = new Set<Place>()
let writing: Promise<unknown> | null = null

/** Registers an editor until its last save has ended; the returned function removes it. */
export function registerPendingText(save: SavePendingText, take: TakeWrittenPage = () => undefined): () => void {
  const place = { save, take }
  places.add(place)
  return () => {
    places.delete(place)
  }
}

/** Saves everything still waiting, before something reads the project's files. False when any of it could not be saved. */
export async function savePendingText(except?: SavePendingText): Promise<boolean> {
  const waiting = [...places].filter(({ save }) => save !== except)
  return (await Promise.all(waiting.map(({ save }) => save()))).every(Boolean)
}

/**
 * Runs a command that writes a page and hands it to the editors that show it. Their saves wait for it:
 * sent in the meantime, they would put the page without the added text back. The editors show the page at once: a key
 * pressed before that would report the text without the note.
 */
export async function writePage<T extends { targetDocument: DocumentRecord }>(projectPath: string, command: () => Promise<T>): Promise<T> {
  const run = command().then((response) => {
    flushSync(() => {
      for (const { take } of places) take(response.targetDocument, projectPath)
    })
    return response
  })
  const ended = Promise.allSettled([writing, run])
  writing = ended
  void ended.then(() => {
    if (writing === ended) writing = null
  })
  return run
}

/** The command writing a page now, or null. */
export function pageBeingWritten(): Promise<unknown> | null {
  return writing
}

/**
 * The text on the screen with what the command added to the saved one: at the same place or, if words typed since then
 * moved it, at the end. The command trims the page it writes, so the two are compared from their first word.
 */
export function withAddedText(onScreen: string, saved: string, written: string): string {
  if (onScreen === saved) return written
  const screen = onScreen.trimStart()
  const lead = onScreen.slice(0, onScreen.length - screen.length)
  const page = saved.trim()
  let start = 0
  while (start < page.length && page[start] === written[start]) start += 1
  const rest = page.slice(start).trim()
  const added = written.slice(start, rest && written.endsWith(rest) ? -rest.length : undefined)
  return rest && screen.startsWith(page.slice(0, start))
    ? lead + screen.slice(0, start) + added + screen.slice(start)
    : `${onScreen.trimEnd()}\n\n${added.trim()}\n`
}
