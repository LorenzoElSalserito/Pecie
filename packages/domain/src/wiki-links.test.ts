import { describe, expect, it } from 'vitest'

import { WIKI_LINK_PATTERN, parseWikiLink, wikiLinksToText } from './wiki-links'

describe('wiki links', () => {
  it('reads the title and the shown text', () => {
    const [plain, labelled] = [...'[[Harbour]] and [[ Dawn chapter | the dawn ]]'.matchAll(WIKI_LINK_PATTERN)]
    expect(parseWikiLink(plain)).toEqual({ target: 'Harbour', label: 'Harbour' })
    expect(parseWikiLink(labelled)).toEqual({ target: 'Dawn chapter', label: 'the dawn' })
  })

  it('turns links into plain text but leaves code as written', () => {
    const markdown = 'See [[Harbour]] and [[Dawn|the dawn]].\n\n```md\n[[Kept]]\n```\n\nInline `[[kept too]]` here, then [[End]].'
    expect(wikiLinksToText(markdown)).toBe(
      'See Harbour and the dawn.\n\n```md\n[[Kept]]\n```\n\nInline `[[kept too]]` here, then End.'
    )
  })

  it('falls back to the title when the shown text is empty', () => {
    expect(wikiLinksToText('[[Harbour|]]')).toBe('Harbour')
  })
})
