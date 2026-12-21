import type * as Monaco from 'monaco-editor'

import { tokens } from '@pecie/ui'

export type PecieMonacoTheme = 'pecie-light' | 'pecie-dark'

type ThemeColors = Record<'surface' | 'text' | 'textMuted' | 'textSubtle' | 'accent' | 'focus', string>

const hex = (value: string): string => value.replace('#', '')

/** Markdown token colors drawn from the Pecie palette instead of Monaco's default blue and red. */
function themeData(base: 'vs' | 'vs-dark', colors: ThemeColors): Monaco.editor.IStandaloneThemeData {
  return {
    base,
    inherit: true,
    rules: [
      { token: 'keyword', foreground: hex(colors.accent) },
      { token: 'string', foreground: hex(colors.focus) },
      { token: 'string.link', foreground: hex(colors.focus), fontStyle: 'underline' },
      { token: 'variable', foreground: hex(colors.textMuted) },
      { token: 'variable.source', foreground: hex(colors.textMuted) },
      { token: 'comment', foreground: hex(colors.textSubtle), fontStyle: 'italic' },
      { token: 'strong', fontStyle: 'bold' },
      { token: 'emphasis', fontStyle: 'italic' }
    ],
    colors: {
      'editor.background': colors.surface,
      'editor.foreground': colors.text,
      'editorCursor.foreground': colors.accent,
      'editor.selectionBackground': `${colors.accent}40`,
      'editor.inactiveSelectionBackground': `${colors.accent}24`
    }
  }
}

export function definePecieMonacoThemes(monaco: typeof Monaco): void {
  monaco.editor.defineTheme('pecie-light', themeData('vs', tokens.color.light))
  monaco.editor.defineTheme('pecie-dark', themeData('vs-dark', tokens.color.dark))
}

export function currentPecieMonacoTheme(): PecieMonacoTheme {
  return document.documentElement.dataset.theme === 'dark' ? 'pecie-dark' : 'pecie-light'
}
