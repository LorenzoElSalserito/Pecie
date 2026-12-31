import { describe, expect, it } from 'vitest'

import { exportFileExtension } from './export-profiles'
import { wordMatcher } from './pages'

describe('wordMatcher', () => {
  it('finds the beginning of words, without case or accents', () => {
    const words = wordMatcher('PERCHE mar')
    expect(words?.every('Perché il mare?')).toBe(true)
    expect(words?.every('Perché no')).toBe(false)
    expect(words?.some('Perché no')).toBe(true)
    expect(wordMatcher('are')?.some('Il mare')).toBe(false)
  })

  it('takes a word with a dash as its parts in a row, as the search index does', () => {
    const words = wordMatcher('tide-tables')
    expect(words?.every('The tide tables of 1820')).toBe(true)
    expect(words?.every('Tables of the tide')).toBe(false)
  })

  it('treats signs as text, not as a pattern, and knows when no word is left', () => {
    expect(wordMatcher('c++ (draft)')?.every('C, a draft')).toBe(true)
    expect(wordMatcher('- * ()')).toBeUndefined()
  })
})

it('names the file of each export format', () => {
  expect(['pdf', 'latex', 'jats', 'tei', 'md'].map(exportFileExtension)).toEqual(['pdf', 'tex', 'xml', 'xml', 'md'])
})
