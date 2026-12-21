import type * as Monaco from 'monaco-editor'

import type { EditorFormatAction } from '../types'

/** The keyboard shortcut of each formatting-bar action, as shown in its tooltip and in the guide. */
export const FORMATTING_SHORTCUTS = {
  heading: 'Ctrl+Alt+1',
  bold: 'Ctrl+B',
  italic: 'Ctrl+I',
  underline: 'Ctrl+U',
  strikethrough: 'Ctrl+Shift+X',
  bullets: 'Ctrl+Shift+7',
  numbered: 'Ctrl+Shift+8',
  checklist: 'Ctrl+Shift+9',
  quote: 'Ctrl+Shift+.',
  link: 'Ctrl+K',
  image: 'Ctrl+Shift+I',
  citation: 'Ctrl+Alt+C',
  footnote: 'Ctrl+Alt+F',
  inlineCode: 'Ctrl+E',
  codeBlock: 'Ctrl+Alt+E',
  highlight: 'Ctrl+Alt+H',
  superscript: 'Ctrl+.',
  subscript: 'Ctrl+,',
  table: 'Ctrl+Alt+T'
} as const satisfies Partial<Record<EditorFormatAction, string>>

type KeyApi = Pick<typeof Monaco, 'KeyMod' | 'KeyCode'>

const NAMED_KEYS: Record<string, keyof typeof Monaco.KeyCode> = {
  '.': 'Period',
  ',': 'Comma'
}

/**
 * Turns a shortcut as shown in the formatting bar ("Ctrl+Shift+X") into a Monaco keybinding.
 * Ctrl means Cmd on macOS, as Monaco's CtrlCmd does. Returns null for a key it does not know.
 */
export function shortcutToKeybinding(shortcut: string, monaco: KeyApi): number | null {
  const parts = shortcut.split('+')
  const key = parts.pop()
  if (!key) return null
  let modifiers = 0
  for (const part of parts) {
    if (part === 'Ctrl') modifiers |= monaco.KeyMod.CtrlCmd
    else if (part === 'Shift') modifiers |= monaco.KeyMod.Shift
    else if (part === 'Alt') modifiers |= monaco.KeyMod.Alt
    else return null
  }
  const name = /^[A-Z]$/.test(key)
    ? `Key${key}`
    : /^[0-9]$/.test(key)
      ? `Digit${key}`
      : NAMED_KEYS[key]
  const code = name ? (monaco.KeyCode as unknown as Record<string, number>)[name] : undefined
  return typeof code === 'number' ? modifiers | code : null
}
