import type { DocumentChangedEvent } from '@pecie/schemas'

/** A change to the open document that the editor still has to read. */
export type ExternalChange = Omit<DocumentChangedEvent, 'projectPath'> & {
  /** It came while the editor's own save was running or waiting for its turn. */
  duringSave: boolean
}

/**
 * The change to read after one more event. An earlier one that was not read yet stays part of it:
 * an assistant often writes the text and then the details of a page.
 */
export function withChange(waiting: ExternalChange | null, event: DocumentChangedEvent, duringSave: boolean): ExternalChange {
  const { documentId, source, textChanged } = event
  const earlier = waiting?.documentId === documentId ? waiting : null
  return {
    documentId,
    source,
    textChanged: textChanged || earlier?.textChanged === true,
    duringSave: duringSave || earlier?.duringSave === true
  }
}

/** Whether the disk holds the page the editor shows. The disk drops the blank lines around a text and ends it with one line break. */
export function isSamePage(onDisk: { title: string; body: string }, shown: { title: string; body: string }): boolean {
  return onDisk.title === shown.title && onDisk.body.trim() === shown.body.trim()
}

/**
 * Where the caret goes when the text around it changes: it stays beside the words it was among. On an empty last line
 * the writer is about to add something, so it goes to the new end.
 */
export function caretAfterChange(before: string, after: string, caret: number): number {
  const [written, following] = [before.slice(0, caret), before.slice(caret)]
  if (!following.trim() && /\n\s*$/.test(written)) return after.length
  if (after.startsWith(written)) return caret
  return after.endsWith(following) ? after.length - following.length : Math.min(caret, after.length)
}

/** What the writer is told afterwards. */
export type ExternalChangeOutcome = 'reloaded' | 'kept-local'

/**
 * What the editor does when something other than itself (a plugin hook, an assistant) saved the open document.
 * - `reload`: nothing local to lose, show the saved version now.
 * - `after-save`: the editor's own save is in flight; reload once it returns, or the save response
 *   would put the older text back on screen.
 * - `keep-local`: the writer has unsaved edits; they win and the next save replaces the outside change.
 */
export type ExternalChangeAction = 'reload' | 'after-save' | 'keep-local'

export function decideExternalChange(state: { saving: boolean; hasUnsavedChanges: boolean }): ExternalChangeAction {
  if (state.saving) {
    return 'after-save'
  }
  return state.hasUnsavedChanges ? 'keep-local' : 'reload'
}

/**
 * What the writer is told once the version on the disk was read, or null when there is nothing to tell.
 * When an assistant changed the text and the disk still holds what the editor shows, the save that was waiting
 * took the place of the other text, which is in the Timeline only. A plugin hook runs inside the save, after it.
 */
export function externalChangeOutcome(
  change: ExternalChange,
  { newText, unsavedText }: { newText: boolean; unsavedText: boolean }
): ExternalChangeOutcome | null {
  if (newText && unsavedText) return change.textChanged ? 'kept-local' : null
  if (newText) return 'reloaded'
  return change.source === 'assistant' && change.textChanged && change.duringSave ? 'kept-local' : null
}

/** The text that tells the person who changed the document they have open, and which version they see. */
export function externalChangeMessage(outcome: ExternalChangeOutcome, source: DocumentChangedEvent['source']): string {
  if (source === 'assistant') return outcome === 'reloaded' ? 'documentUpdatedByAssistant' : 'assistantChangeKeptLocal'
  return outcome === 'reloaded' ? 'documentUpdatedByPlugin' : 'pluginChangeKeptLocal'
}
