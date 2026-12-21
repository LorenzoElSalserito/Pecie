import { describe, expect, it } from 'vitest'

import { applyFont, fontIdsUsedIn, stripFont } from './inline-fonts'

describe('fonts on parts of a document', () => {
  it('wraps words in a span and paragraphs in a block', () => {
    expect(applyFont('quiet harbour', 'lora')).toBe('[quiet harbour]{.font-lora}')
    expect(applyFont('First line.\n\nSecond line.', 'inter')).toBe('::: {.font-inter}\nFirst line.\n\nSecond line.\n:::')
  })

  it('replaces a font already applied and removes it on request', () => {
    expect(applyFont('[quiet harbour]{.font-lora}', 'inter')).toBe('[quiet harbour]{.font-inter}')
    expect(applyFont('::: {.font-inter}\nA.\n\nB.\n:::', 'lora')).toBe('::: {.font-lora}\nA.\n\nB.\n:::')
    expect(applyFont('[quiet harbour]{.font-lora}', null)).toBe('quiet harbour')
    expect(stripFont('plain words')).toBe('plain words')
  })

  it('finds the fonts a document uses', () => {
    const markdown = 'A [word]{.font-lora} and\n\n::: {.font-roboto-mono}\nCode-like.\n:::\n\n[again]{.font-lora}'
    expect(fontIdsUsedIn(markdown)).toEqual(['lora', 'roboto-mono'])
  })
})
