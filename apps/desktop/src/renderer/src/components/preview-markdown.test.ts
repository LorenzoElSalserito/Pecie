import { describe, expect, it } from 'vitest'

import { renderPreviewMarkdown } from './preview-markdown'

const pages = new Map([['harbour', 'node-harbour']])
const missing = (title: string): string => `No page called ${title}`

describe('preview markdown', () => {
  it('links to pages of the project and marks the missing ones', () => {
    const html = renderPreviewMarkdown('See [[Harbour|the harbour]] and [[Lighthouse]].', pages, missing)
    expect(html).toContain('<a class="wiki-link" data-node-id="node-harbour" href="#">the harbour</a>')
    expect(html).toContain('<span class="wiki-link wiki-link--missing" title="No page called Lighthouse">Lighthouse</span>')
  })

  it('matches titles whatever their case and leaves code alone', () => {
    const html = renderPreviewMarkdown('[[HARBOUR]] and `[[Harbour]]`', pages, missing)
    expect(html).toContain('data-node-id="node-harbour" href="#">HARBOUR</a>')
    expect(html).toContain('<code>[[Harbour]]</code>')
  })

  it('escapes what the writer typed', () => {
    const html = renderPreviewMarkdown('[[<b>x</b>|"<i>"]]', pages, missing)
    expect(html).not.toContain('<b>')
    expect(html).toContain('&quot;&lt;i&gt;&quot;')
  })

  it('shows parts of the text in their own font, with the Markdown inside still rendered', () => {
    const html = renderPreviewMarkdown('A [**bold** word]{.font-lora} here.\n\n::: {.font-roboto-mono}\nFirst.\n\nSecond [[Harbour]].\n:::\n\nAfter.', pages, missing)
    expect(html).toContain(`<span class="pecie-font" data-font="lora" style="font-family: &#39;Lora&#39;, Georgia`)
    expect(html).toContain('<strong>bold</strong> word</span>')
    expect(html).toMatch(/<div class="pecie-font" data-font="roboto-mono" style="font-family: &#39;Roboto Mono&#39;[^"]*"><p>First\.<\/p>\n<p>Second <a class="wiki-link"/)
    expect(html).toContain('<p>After.</p>')
  })

  it('keeps the default font for a name the catalog lacks', () => {
    const html = renderPreviewMarkdown('[x]{.font-comic-sans}', pages, missing)
    expect(html).toContain('<span class="pecie-font" data-font="comic-sans">x</span>')
  })
})

describe('named styles in the preview', () => {
  const render = (markdown: string): string => renderPreviewMarkdown(markdown, new Map(), () => '')

  it('mark paragraphs and words with the id of their style', () => {
    expect(render('Before.\n\n::: {.scene}\nINT. *Night*\n\nTwo\n:::\n\nAfter [the Gazette]{.publication}.')).toBe(
      '<p>Before.</p>\n<div class="pecie-style" data-style="scene"><p>INT. <em>Night</em></p>\n<p>Two</p>\n</div>\n<p>After <span class="pecie-style" data-style="publication">the Gazette</span>.</p>\n'
    )
  })

  it('can hold a passage with its own font', () => {
    const html = render('::: {.scene}\n::: {.font-lora}\nOne\n:::\n:::\n\n[a [b]{.font-lora}]{.title}')
    expect(html).toMatch(/data-style="scene"><div class="pecie-font" data-font="lora"[^>]*><p>One<\/p>\n<\/div>\n<\/div>/)
    expect(html).toMatch(/data-style="title">a <span class="pecie-font" data-font="lora"[^>]*>b<\/span><\/span>/)
    expect(html).not.toContain(':::')
  })

  it('leaves code, links and lists alone', () => {
    expect(render('```\n::: {.scene}\nx\n:::\n```')).toContain('::: {.scene}')
    expect(render('[a](https://example.org) [x] {.y}')).toContain('<a href="https://example.org">a</a> [x] {.y}')
  })
})
