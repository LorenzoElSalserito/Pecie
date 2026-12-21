import { describe, expect, it } from 'vitest'

import { parseFrontmatter, parseFrontmatterBlock, slugify, stripFrontmatter } from './markdown-text'

const document = '---\ntitle: Capitolo uno\ndraft: true\nexport: false\ntags: [a, b , ]\nnot a pair\n---\n\nBody --- with a rule\n'

describe('markdown text helpers', () => {
  it('slugifies accents, symbols and edges', () => {
    expect(slugify('  Él è Perché? 2026!  ')).toBe('el-e-perche-2026')
    expect(slugify('***')).toBe('')
  })

  it('parses booleans, lists and plain values, skipping lines without a colon', () => {
    expect(parseFrontmatter(document)).toEqual({ title: 'Capitolo uno', draft: true, export: false, tags: ['a', 'b'] })
  })

  it('keeps bracketed values as text when lists are off', () => {
    expect(parseFrontmatter(document, { lists: false }).tags).toBe('[a, b , ]')
    expect(parseFrontmatterBlock('tags: [x]', { lists: false })).toEqual({ tags: '[x]' })
  })

  it('ignores documents that do not open with a fence', () => {
    expect(parseFrontmatter('intro\n---\ntitle: x\n---\n')).toEqual({})
    expect(parseFrontmatter('---\nunterminated')).toEqual({})
    expect(stripFrontmatter('intro\n---\ntitle: x\n---\n')).toBe('intro\n---\ntitle: x\n---\n')
  })

  it('strips the frontmatter and keeps later rules in the body', () => {
    expect(stripFrontmatter(document)).toBe('Body --- with a rule\n')
  })
})
