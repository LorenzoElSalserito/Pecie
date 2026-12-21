import { describe, expect, it } from 'vitest'

import { FORMATTING_SHORTCUTS, shortcutToKeybinding } from './formatting-keybindings'

// The same bit layout Monaco uses: modifiers in the high bits, key code in the low byte.
const monaco = {
  KeyMod: { CtrlCmd: 1 << 11, Shift: 1 << 10, Alt: 1 << 9, WinCtrl: 1 << 8 },
  KeyCode: { KeyB: 32, KeyX: 54, Digit1: 22, Digit7: 28, Period: 86, Comma: 85 }
} as unknown as Parameters<typeof shortcutToKeybinding>[1]

describe('formatting shortcuts', () => {
  it('turns the labels of the formatting bar into editor keybindings', () => {
    expect(shortcutToKeybinding('Ctrl+B', monaco)).toBe((1 << 11) | 32)
    expect(shortcutToKeybinding('Ctrl+Shift+X', monaco)).toBe((1 << 11) | (1 << 10) | 54)
    expect(shortcutToKeybinding('Ctrl+Alt+1', monaco)).toBe((1 << 11) | (1 << 9) | 22)
    expect(shortcutToKeybinding('Ctrl+Shift+7', monaco)).toBe((1 << 11) | (1 << 10) | 28)
    expect(shortcutToKeybinding('Ctrl+.', monaco)).toBe((1 << 11) | 86)
    expect(shortcutToKeybinding('Ctrl+,', monaco)).toBe((1 << 11) | 85)
  })

  it('refuses keys and modifiers it does not know instead of binding the wrong key', () => {
    expect(shortcutToKeybinding('Hyper+B', monaco)).toBeNull()
    expect(shortcutToKeybinding('Ctrl+F13', monaco)).toBeNull()
    expect(shortcutToKeybinding('', monaco)).toBeNull()
  })

  it('binds every shortcut the formatting bar shows, each to a different key', () => {
    // Every key name Monaco knows for letters, digits and the two punctuation keys used.
    const keyCode = Object.fromEntries([
      ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter, index) => [`Key${letter}`, 31 + index]),
      ...[...'0123456789'].map((digit, index) => [`Digit${digit}`, 21 + index]),
      ['Period', 86],
      ['Comma', 85]
    ])
    const api = {
      KeyMod: { CtrlCmd: 1 << 11, Shift: 1 << 10, Alt: 1 << 9, WinCtrl: 1 << 8 },
      KeyCode: keyCode
    } as unknown as Parameters<typeof shortcutToKeybinding>[1]
    const bindings = Object.values(FORMATTING_SHORTCUTS).map((shortcut) =>
      shortcutToKeybinding(shortcut, api)
    )
    expect(bindings).not.toContain(null)
    expect(new Set(bindings).size).toBe(bindings.length)
  })
})
