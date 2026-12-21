import { FORMATTING_SHORTCUTS } from '../components/editor/formatting-keybindings'
import type { ManualContent, ShortcutId } from './structure'

/** The keys of every shortcut, written with the English key names that `displayShortcut` translates. */
export const SHORTCUT_KEYS: Record<ShortcutId, string> = {
  save: 'Ctrl+S',
  ...FORMATTING_SHORTCUTS,
  structureMove: '↑ / ↓',
  structureFirstLast: 'Home / End',
  structureOpenClose: '→ / ←',
  structureOpenPage: 'Enter',
  structureReorder: 'Alt+↑ ↓ → ←',
  structureDelete: 'Delete',
  leaveFocus: 'Escape'
}

export const EDITING_SHORTCUTS: ShortcutId[] = [
  'save',
  ...(Object.keys(FORMATTING_SHORTCUTS) as ShortcutId[])
]
export const STRUCTURE_SHORTCUTS: ShortcutId[] = [
  'structureMove',
  'structureFirstLast',
  'structureOpenClose',
  'structureOpenPage',
  'structureReorder',
  'structureDelete',
  'leaveFocus'
]

const KEY_NAME = /\b(Ctrl|Shift|Alt|Home|End|Enter|Delete|Escape)\b/g

/** Writes a shortcut with the key names printed on keyboards for the manual's language, e.g. Strg+B in German. */
export function displayShortcut(
  keys: string,
  names: ManualContent['shortcuts']['keyNames']
): string {
  return keys.replace(KEY_NAME, (name: string) => names[name as keyof typeof names])
}
