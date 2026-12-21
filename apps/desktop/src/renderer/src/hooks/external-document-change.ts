/** What the writer is told afterwards. */
export type ExternalChangeOutcome = 'reloaded' | 'kept-local'

/**
 * What the editor does when something other than itself (a plugin hook) saved the open document.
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
