/** Saves the text still waiting for its autosave, after the save already running if any. False when it could not. */
export type SavePendingText = () => Promise<boolean>

const places = new Set<SavePendingText>()

/** Registers an editor for as long as it is open; the returned function removes it. */
export function registerPendingText(save: SavePendingText): () => void {
  places.add(save)
  return () => {
    places.delete(save)
  }
}

/** Saves everything still waiting, before something reads the project's files. False when any of it could not be saved. */
export async function savePendingText(): Promise<boolean> {
  return (await Promise.all([...places].map((save) => save()))).every(Boolean)
}
