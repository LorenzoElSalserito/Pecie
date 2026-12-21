import { describe, expect, it } from 'vitest'

import { globalThemeStyles } from './theme.css'
import { tokens } from './tokens'

describe('length tokens', () => {
  it('emit units, so every var() that reads them is a valid length', () => {
    for (const [key, value] of Object.entries(tokens.radius)) {
      expect(globalThemeStyles).toContain(`--pecie-radius-${key}: ${value}px;`)
    }
    // Spacing is in rem so it follows the UI zoom, which scales the root font size.
    for (const [key, value] of Object.entries(tokens.spacing)) {
      expect(globalThemeStyles).toContain(`--pecie-space-${key}: ${value / 16}rem;`)
    }
  })

  it('use one spacing scale', () => {
    expect(tokens.spacing).toEqual({ xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 })
  })

  it('use the shared corner scale', () => {
    expect(tokens.radius).toEqual({ none: 0, xs: 4, sm: 6, md: 10, lg: 12, xl: 16, full: 9999 })
  })
})
