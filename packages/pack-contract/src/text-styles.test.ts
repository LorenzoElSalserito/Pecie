import { describe, expect, it } from 'vitest'

import { validatePackManifest, type TemplatePackManifest } from './index'

const pack = (extra: Record<string, unknown>): unknown => ({
  format: 'pecie-template-pack',
  formatVersion: 1,
  id: 'org.example.screenplay',
  version: '1.0.0',
  title: 'Screenplay',
  publisher: { name: 'Example' },
  license: 'MIT',
  compatibility: { pecie: '>=0.2.20' },
  assets: [],
  ...extra
})
const issues = (extra: Record<string, unknown>): string[] =>
  validatePackManifest(pack(extra)).map(({ code, path }) => `${code} ${path}`)

describe('text styles of a pack', () => {
  it('accepts paragraph and text styles, with or without a look', () => {
    const textStyles: TemplatePackManifest['textStyles'] = [
      {
        id: 'character',
        name: 'Character',
        kind: 'paragraph',
        next: 'dialogue',
        look: {
          fontFamily: 'Courier Prime',
          fontSize: 12,
          uppercase: true,
          indentLeft: 55,
          indentFirstLine: -5,
          keepWithNext: true,
          keepTogether: true,
          borderTop: { width: 0.3, color: '#a35' },
          borderBottom: { width: 0.3 }
        }
      },
      { id: 'dialogue', name: 'Dialogue', kind: 'paragraph', next: 'dialogue' },
      { id: 'publication', name: 'Name of a publication', kind: 'text', look: { italic: true, letterSpacing: 0.5 } }
    ]
    expect(issues({ textStyles })).toEqual([])
  })

  it('refuses ids that already mean something and names used twice', () => {
    expect(
      issues({
        textStyles: [
          { id: 'font-lora', name: 'One', kind: 'text' },
          { id: 'pecie-kind-thesis', name: 'Two', kind: 'text' },
          { id: 'unnumbered', name: 'Three', kind: 'paragraph' },
          { id: 'fourth', name: 'one', kind: 'paragraph' },
          { id: 'fifth', name: 'Tab\there', kind: 'paragraph' }
        ]
      })
    ).toEqual([
      'invalid-id /textStyles/0/id',
      'invalid-id /textStyles/1/id',
      'invalid-id /textStyles/2/id',
      'duplicate-id /textStyles/3/name',
      'unknown-value /textStyles/4/name'
    ])
  })

  it('refuses looks that would not reach the page as written', () => {
    expect(
      issues({
        textStyles: [
          { id: 'a', name: 'A', kind: 'paragraph', next: 'b', look: { color: 'red', fontSize: 0, borderTop: {} } },
          { id: 'b', name: 'B', kind: 'text', next: 'a', look: { indentLeft: 10, bold: true, italic: 'yes' } }
        ]
      })
    ).toEqual([
      'unknown-value /textStyles/0/look/color',
      'unknown-value /textStyles/0/look/fontSize',
      'missing-field /textStyles/0/look/borderTop/width',
      'unknown-value /textStyles/1/next',
      'wrong-type /textStyles/1/look/italic',
      'unknown-value /textStyles/1/look/indentLeft',
      'unknown-reference /textStyles/0/next'
    ])
  })
})

describe('document kinds of a pack', () => {
  it('names kinds of Pecie, each once', () => {
    expect(issues({ documentKinds: ['thesis', 'videoScript'] })).toEqual([])
    expect(issues({ documentKinds: [] })).toEqual(['missing-field /documentKinds/0'])
    expect(issues({ documentKinds: ['thesis', 'thesis', 'novel', 1] })).toEqual([
      'duplicate-id /documentKinds/1',
      'unknown-value /documentKinds/2',
      'wrong-type /documentKinds/3'
    ])
  })
})
