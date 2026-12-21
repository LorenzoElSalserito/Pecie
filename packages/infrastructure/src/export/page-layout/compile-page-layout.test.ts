import type { BlockDefinition, PageMasterDefinition, PageMasterRole, RuleSetDefinition } from '@pecie/pack-contract'
import { describe, expect, it } from 'vitest'

import { compilePageLayout, type PageLayoutInput } from './compile-page-layout'

const text = (value: string): BlockDefinition => ({ id: 'text', kind: 'text', text: value })

function master(id: string, role: PageMasterRole, blocks: BlockDefinition[] = [text(id)]): PageMasterDefinition {
  return {
    id,
    role,
    size: { width: 148, height: 210 },
    margins: { top: 20, right: 15, bottom: 20, left: 25 },
    zones: [{ id: 'zone', layout: 'stack', frame: { x: 10, y: 5, width: 100, height: 10 }, blocks }]
  }
}

const compile = (
  pageMasters: PageMasterDefinition[],
  input: Partial<PageLayoutInput> & { rules?: RuleSetDefinition[] } = {}
) =>
  compilePageLayout({
    manifest: { pageMasters, rules: input.rules, ...input.manifest },
    fields: {},
    documentKind: 'thesis',
    assetUrl: (path) => `file:///pack/${path}`,
    ...input
  })

/** Id of the page master a page uses, read from the layer in its corner box. */
function masterOn(css: string, page: string): string | undefined {
  const start = css.indexOf(`@page ${page} {`)
  return start < 0 ? undefined : /element\(pecie-(.+?)-(?:decimal|lower-roman)-over\)/.exec(css.slice(start))?.[1]
}

describe('page masters', () => {
  it('gives every part its own pages, and the look of the body to the parts without one', () => {
    const { css, template } = compile([
      master('odd', 'body-odd'),
      master('even', 'body-even'),
      master('opener', 'chapter-opener'),
      master('sources', 'bibliography')
    ])
    expect(masterOn(css, 'pecie-body:right')).toBe('odd')
    expect(masterOn(css, 'pecie-body:left')).toBe('even')
    expect(masterOn(css, 'pecie-body:nth(1 of pecie-body):left')).toBe('opener')
    expect(masterOn(css, 'pecie-bibliography:left')).toBe('sources')
    expect(masterOn(css, 'pecie-appendix:left')).toBe('even')
    expect(masterOn(css, 'pecie-cover:right')).toBeUndefined()
    // Without a cover or a title page the document still shows its title.
    expect(template).toContain('id="title-block-header"')
    expect(template).not.toContain('page: pecie-cover')
  })

  it('names the kind of document for the theme, when the project has one', () => {
    const page = [master('page', 'body-odd')]
    expect(compile(page, { documentKind: 'videoScript' }).template).toContain('<body class="pecie-kind-videoScript">')
    expect(compile(page, { documentKind: 'blank' }).template).toContain('<body>')
  })

  it('uses one body page for both sides when the pack has only one', () => {
    const { css } = compile([master('page', 'body-even')])
    expect(masterOn(css, 'pecie-body:right')).toBe('page')
    expect(masterOn(css, 'pecie-body:left')).toBe('page')
  })

  it('takes the first rule that holds, then the first page master without rules', () => {
    const covers = [master('plain', 'cover'), master('thesis', 'cover'), master('named', 'cover')]
    const rules: RuleSetDefinition[] = [
      {
        id: 'named',
        pageMaster: 'named',
        when: [
          { kind: 'document-kind', value: 'thesis' },
          { kind: 'field-exists', value: 'author.institution' }
        ]
      },
      { id: 'thesis', pageMaster: 'thesis', when: [{ kind: 'document-kind', value: 'thesis' }] }
    ]
    const cover = (input: Partial<PageLayoutInput>): string | undefined =>
      masterOn(compile(covers, { rules, ...input }).css, 'pecie-cover:right')
    expect(cover({ fields: { 'author.institution': 'Example University' } })).toBe('named')
    expect(cover({ fields: { 'author.institution': ' ' } })).toBe('thesis')
    expect(cover({ documentKind: 'book' })).toBe('plain')
    expect(
      masterOn(compile(covers.slice(1), { rules, documentKind: 'book' }).css, 'pecie-cover:right')
    ).toBeUndefined()
  })

  it('applies page conditions page by page', () => {
    const { css } = compile([master('first', 'body-odd'), master('left', 'body-odd'), master('other', 'body-odd')], {
      rules: [
        { id: 'first', pageMaster: 'first', when: [{ kind: 'first' }] },
        { id: 'left', pageMaster: 'left', when: [{ kind: 'even' }] }
      ]
    })
    expect(masterOn(css, 'pecie-body:nth(1 of pecie-body):left')).toBe('first')
    expect(masterOn(css, 'pecie-body:left')).toBe('left')
    expect(masterOn(css, 'pecie-body:right')).toBe('other')
  })

  it('starts the numbers again at the first chapter only with roman front pages', () => {
    const pages = [master('front', 'front-matter', [{ id: 'number', kind: 'page-number' }]), master('body', 'body-odd')]
    const roman = compile(pages, { pageNumbering: 'roman-then-arabic' })
    expect(roman.css).toContain('@page pecie-start:nth(1 of pecie-start) { counter-reset: page 1; }')
    expect(roman.template).toContain('class="pecie-page-lower-roman"')
    const arabic = compile(pages, { pageNumbering: 'arabic' })
    expect(arabic.css).not.toContain('counter-reset')
    expect(arabic.template).toContain('class="pecie-page-decimal"')
  })

  it('runs the contents and the bibliography in the frame of their zone', () => {
    const { css, toc, template, bibliographyTitle } = compile([
      master('contents', 'front-matter', [{ id: 'toc', kind: 'toc', text: 'Contents' }]),
      master('sources', 'bibliography', [{ id: 'sources', kind: 'bibliography', text: 'Sources' }])
    ])
    expect(toc).toBe(true)
    expect(template).toContain('<h1>Contents</h1>')
    expect(bibliographyTitle).toBe('Sources')
    expect(css).toContain('margin: 5mm 38mm 195mm 10mm;')
  })
})

describe('blocks', () => {
  const block = (definition: Partial<BlockDefinition>, input: Partial<PageLayoutInput> = {}): string =>
    /<div class="pecie-zone"[^>]*>(.*)<\/div><\/div>/.exec(
      compile([master('page', 'body-odd', [{ id: 'block', kind: 'text', ...definition }])], input).template
    )?.[1] ?? ''

  it('prints fields as text, never as markup or as Pandoc variables', () => {
    const manifest = { bindings: [{ id: 'title', source: 'project.title' as const, fallback: 'Untitled' }] }
    const page = [master('page', 'body-odd', [{ id: 'title', kind: 'metadata', binding: 'title' }])]
    const print = (title: string): string =>
      compile(page, { manifest: { ...manifest, pageMasters: page }, fields: { 'project.title': title } }).template
    expect(print('<script> & $body$')).toContain('&lt;script&gt; &amp; $$body$$')
    expect(print('  ')).toContain('Untitled')
  })

  it('leaves out blocks with nothing to print', () => {
    expect(block({ text: '' })).toBe('')
    expect(block({ kind: 'image' })).toBe('')
    expect(block({ kind: 'qr' })).toBe('')
  })

  it('formats rich text, page numbers and running heads', () => {
    expect(block({ kind: 'rich-text', text: '**Bold** and *italic*\nnext' })).toContain(
      '<strong>Bold</strong> and <em>italic</em><br/>next'
    )
    expect(block({ kind: 'page-number', text: '{page} of {pages}' })).toContain(
      '<span class="pecie-page-decimal"></span> of <span class="pecie-pages"></span>'
    )
    expect(block({ kind: 'running-header' })).toContain('class="pecie-chapter"')
    expect(block({ kind: 'running-header', text: 'Draft' })).toContain('>Draft<')
  })

  it('places blocks and turns their style into CSS', () => {
    expect(
      block({
        text: 'x',
        frame: { x: 1, y: 2, width: 30, height: 4 },
        style: { fontFamily: 'Figtree', fontSize: 9, fontWeight: 600, italic: true, align: 'center', color: '#a34a24' }
      })
    ).toContain(
      'width: 30mm; height: 4mm; margin-left: auto; margin-right: auto; font-family: \'Figtree\'; font-size: 9pt; font-weight: 600; font-style: italic; text-align: center; color: #a34a24'
    )
    expect(block({ kind: 'line', style: { borderWidth: 0.5, color: '#112233' } })).toContain(
      'border-top: 0.5mm solid #112233'
    )
    expect(block({ kind: 'logo', assetPath: 'brand/logo.svg', style: { fit: 'cover' } })).toContain(
      'src="file:///pack/brand/logo.svg" alt="" style="object-fit: cover"'
    )
  })
})
