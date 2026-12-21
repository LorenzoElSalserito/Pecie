import { describe, expect, it } from 'vitest'

import {
  applyParagraphStyle,
  applyWordStyle,
  markedBlockAtStart,
  markedSpanAtStart,
  stripTextMarks,
  textStyleCss,
  textStylesUsedIn
} from './text-styles'

/** The whole document after the change, with `|` where the cursor goes. */
function styled(document: string, first: number, last: number, id: string | null): string {
  const change = applyParagraphStyle(document, first, last, id)
  const replacement = change.lines.map((line, index) => (index === change.cursorLine ? `${line}|` : line))
  const lines = document.split('\n')
  lines.splice(change.firstLine, change.lastLine - change.firstLine + 1, ...replacement)
  return lines.join('\n')
}

function words(line: string, id: string | null): string {
  const start = line.indexOf('<')
  const end = line.replace('<', '').indexOf('>')
  const plain = line.replace(/[<>]/g, '')
  const change = applyWordStyle(plain, start, end, id, 'text')
  return change ? plain.slice(0, change.start) + change.text + plain.slice(change.end) : plain
}

describe('reading marked text', () => {
  it('finds a block with others inside it, and leaves code alone', () => {
    const block = '::: {.scene}\n::: {.font-lora}\nINT.\n:::\n\n```\n:::\n```\n:::'
    expect(markedBlockAtStart(`${block}\nAfter`)).toEqual({
      raw: `${block}\n`,
      id: 'scene',
      body: '::: {.font-lora}\nINT.\n:::\n\n```\n:::\n```'
    })
    expect(markedBlockAtStart('::: {.scene}\nnever closed')).toBeUndefined()
    expect(markedBlockAtStart('Text\n::: {.scene}\nx\n:::')).toBeUndefined()
  })

  it('finds marked words with others inside them', () => {
    expect(markedSpanAtStart('[the [Gazette]{.font-lora} of \\] May]{.publication}, she said')).toEqual({
      raw: '[the [Gazette]{.font-lora} of \\] May]{.publication}',
      id: 'publication',
      body: 'the [Gazette]{.font-lora} of \\] May'
    })
    expect(markedSpanAtStart('[a link](https://example.org)')).toBeUndefined()
    expect(markedSpanAtStart('[[A page]]')).toBeUndefined()
    expect(markedSpanAtStart('[]{.empty}')).toBeUndefined()
  })

  it('gives the text back without marks, except in code', () => {
    expect(
      stripTextMarks('::: {.scene}\nINT. [the [Gazette]{.font-lora}]{.publication}\n:::\n\n```\n::: {.scene}\n[x]{.y}\n:::\n```')
    ).toBe('INT. the Gazette\n\n```\n::: {.scene}\n[x]{.y}\n:::\n```')
    expect(stripTextMarks('[a link](u) and [[A page]] :::')).toBe('[a link](u) and [[A page]] :::')
  })

  it('knows which styles a document uses', () => {
    const styles = [{ id: 'scene' }, { id: 'scene-end' }, { id: 'unused' }]
    expect(textStylesUsedIn('::: {.scene-end}\nx\n:::', styles)).toEqual([{ id: 'scene-end' }])
    expect(textStylesUsedIn('::: {#one .scene width=2}\nx\n:::', styles)).toEqual([{ id: 'scene' }])
  })
})

describe('giving a style to paragraphs', () => {
  it('takes the whole paragraph and parts it from the text around it', () => {
    expect(styled('Before.\n\nOne\ntwo.\n\nAfter.', 3, 3, 'scene')).toBe('Before.\n\n::: {.scene}\nOne\ntwo.|\n:::\n\nAfter.')
    expect(styled('# Title\nText', 1, 1, 'scene')).toBe('::: {.scene}\n# Title\nText|\n:::')
  })

  it('opens an empty block to write in on an empty line', () => {
    expect(styled('Before.\n\n\nAfter.', 2, 2, 'scene')).toBe('Before.\n\n::: {.scene}\n|\n:::\n\nAfter.')
    expect(styled('', 0, 0, 'scene')).toBe('::: {.scene}\n|\n:::')
  })

  it('changes and removes the style a paragraph has, and keeps its font', () => {
    const scene = 'Before.\n\n::: {.scene}\n::: {.font-lora}\nINT.\n:::\n:::\n\nAfter.'
    expect(styled(scene, 4, 4, 'action')).toBe('Before.\n\n::: {.action}\n::: {.font-lora}\nINT.\n:::|\n:::\n\nAfter.')
    expect(styled(scene, 4, 4, null)).toBe('Before.\n\n::: {.font-lora}\nINT.\n:::|\n\nAfter.')
  })

  it('makes one block of a selection over several', () => {
    expect(styled('::: {.a}\nOne\n:::\n\n::: {.b}\nTwo\n:::\n\nThree', 1, 5, 'c')).toBe(
      '::: {.c}\nOne\n\nTwo|\n:::\n\nThree'
    )
  })
})

describe('giving a style to words', () => {
  it('takes the selection, the word at the cursor or a word to replace', () => {
    expect(words('She reads <the Gazette> today', 'publication')).toBe('She reads [the Gazette]{.publication} today')
    expect(words('She reads Gaz<>ette today', 'publication')).toBe('She reads [Gazette]{.publication} today')
    expect(words('She reads <>', 'publication')).toBe('She reads [text]{.publication}')
  })

  it('changes and removes the style words have', () => {
    expect(words('She reads [Gaz<>ette]{.publication} today', 'title')).toBe('She reads [Gazette]{.title} today')
    expect(words('She reads [Gaz<>ette]{.publication} today', null)).toBe('She reads Gazette today')
    expect(words('She reads [Gaz<>ette]{.font-lora} today', null)).toBe('She reads [Gazette]{.font-lora} today')
    expect(words('Nothing <>here', null)).toBe('Nothing here')
  })
})

describe('the look of a style', () => {
  it('goes on each paragraph of a block, or on the words', () => {
    const css = textStyleCss([
      {
        id: 'character',
        kind: 'paragraph',
        look: { fontFamily: "It's", uppercase: true, indentLeft: 55, spaceBefore: 0, keepWithNext: true, color: '#a35', borderTop: { width: 0.3, color: '#123456' } }
      },
      { id: 'publication', kind: 'text', look: { italic: true } },
      { id: 'plain', kind: 'text', look: {} }
    ])
    expect(css).toBe(
      `.character > p, .character > [class*="font"] > p { font-family: 'It\\'s'; text-transform: uppercase; color: #a35; margin-top: 0mm; margin-left: 55mm; break-after: avoid; border-top: 0.3mm solid #123456; padding-top: 1.5mm; }\n.publication { font-style: italic; }\n`
    )
  })

  it('leaves the colours to a page that has its own', () => {
    expect(
      textStyleCss([{ id: 'a', kind: 'text', look: { color: '#111', background: '#eee', italic: false } }], {
        colors: false,
        selector: (id) => `[data-style="${id}"]`
      })
    ).toBe('[data-style="a"] { font-style: normal; }\n')
  })
})
