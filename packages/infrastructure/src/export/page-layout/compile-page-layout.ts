import {
  DOCUMENT_KINDS,
  type BindingSource,
  type BlockDefinition,
  type BlockStyle,
  type PageMasterDefinition,
  type PageMasterRole,
  type TemplatePackManifest,
  type ZoneDefinition
} from '@pecie/pack-contract'
import type { ExportProfile } from '@pecie/schemas'

import { qrCode } from './qr-code'

/**
 * Turns the page masters, bindings and rules of a pack into a stylesheet and a Pandoc template for WeasyPrint.
 *
 * Every page master is drawn once as two full-page layers, one under the text and one over it. The layers are
 * running elements, and each named page puts the right ones in its corner margin boxes.
 */

export interface PageLayoutInput {
  manifest: Pick<TemplatePackManifest, 'pageMasters' | 'bindings' | 'rules' | 'fonts'>
  /** Values of the project fields; empty and missing ones count as not there. */
  fields: Partial<Record<BindingSource, string>>
  /** The document kind as its code, for the `document-kind` rules. */
  documentKind: string
  toc?: boolean
  pageNumbering?: ExportProfile['pageNumbering']
  /** Address of a file of the pack, for the stylesheet and the images. */
  assetUrl: (path: string) => string
}

export interface CompiledPageLayout {
  css: string
  /** Pandoc HTML template. */
  template: string
  toc: boolean
  /** Heading Pandoc puts before the bibliography. */
  bibliographyTitle?: string
}

type PageState = { first: boolean; odd: boolean }
type Numbering = 'decimal' | 'lower-roman'

type Part = {
  /** Name of the CSS page. */
  page: string
  numbering: Numbering
  master: (state: PageState) => PageMasterDefinition | undefined
}

const PAGE_STATES: PageState[] = [
  { first: false, odd: true },
  { first: false, odd: false },
  { first: true, odd: true },
  { first: true, odd: false }
]

const DEFAULT_LINE_WIDTH = 0.3

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Text as HTML inside a Pandoc template, where `$` starts a variable. */
const templateText = (text: string): string => escapeHtml(text).replace(/\$/g, '$$$$')

const lines = (text: string): string => templateText(text).replace(/\r?\n/g, '<br/>')

const richText = (text: string): string =>
  lines(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')

const mm = (value: number): string => `${Number(value.toFixed(3))}mm`

export function compilePageLayout(input: PageLayoutInput): CompiledPageLayout {
  const { manifest, fields } = input
  const masters = manifest.pageMasters ?? []
  const rules = manifest.rules ?? []
  const bindings = new Map((manifest.bindings ?? []).map((binding) => [binding.id, binding]))
  const twoNumberings = input.pageNumbering === 'roman-then-arabic'

  const field = (source: BindingSource): string => fields[source]?.trim() ?? ''

  const conditionHolds = (kind: string, value: string | undefined, state: PageState): boolean => {
    switch (kind) {
      case 'first':
        return state.first
      case 'odd':
        return state.odd
      case 'even':
        return !state.odd
      case 'document-kind':
        return value === input.documentKind
      case 'field-exists':
        return field(value as BindingSource) !== ''
      default:
        return false
    }
  }

  function chooseMaster(role: PageMasterRole, state: PageState): PageMasterDefinition | undefined {
    const candidates = masters.filter((master) => master.role === role)
    const matching = rules.find(
      (rule) =>
        candidates.some((master) => master.id === rule.pageMaster) &&
        rule.when.every(({ kind, value }) => conditionHolds(kind, value, state))
    )
    return candidates.find((master) =>
      matching ? master.id === matching.pageMaster : !rules.some((rule) => rule.pageMaster === master.id)
    )
  }

  const body = (state: PageState): PageMasterDefinition | undefined => {
    const sides: [PageMasterRole, PageMasterRole] = state.odd ? ['body-odd', 'body-even'] : ['body-even', 'body-odd']
    return (
      (state.first ? chooseMaster('chapter-opener', state) : undefined) ??
      chooseMaster(sides[0], state) ??
      chooseMaster(sides[1], state)
    )
  }
  /** Parts without a page master of their own look like the pages of the body. */
  const orBody = (role: PageMasterRole) => (state: PageState) =>
    chooseMaster(role, state) ?? body({ ...state, first: false })
  const exists = (role: PageMasterRole): boolean => PAGE_STATES.some((state) => chooseMaster(role, state))

  const front: Numbering = twoNumberings ? 'lower-roman' : 'decimal'
  const parts: Part[] = [
    { page: 'pecie-cover', numbering: front, master: (state) => chooseMaster('cover', state) },
    { page: 'pecie-title', numbering: front, master: (state) => chooseMaster('title-page', state) },
    { page: 'pecie-front', numbering: front, master: orBody('front-matter') },
    // The first chapter has its own page name, so that the numbers can start again there and only there.
    { page: 'pecie-start', numbering: 'decimal', master: body },
    { page: 'pecie-body', numbering: 'decimal', master: body },
    { page: 'pecie-bibliography', numbering: 'decimal', master: orBody('bibliography') },
    { page: 'pecie-appendix', numbering: 'decimal', master: orBody('appendix') },
    { page: 'pecie-back', numbering: 'decimal', master: (state) => chooseMaster('back-matter', state) }
  ]

  const layers = new Map<string, string>()
  const pageRules: string[] = []
  for (const part of parts) {
    const chosen = PAGE_STATES.map((state) => part.master(state))
    PAGE_STATES.forEach((state, index) => {
      const master = chosen[index]
      if (!master) return
      const selector = `${part.page}${state.first ? `:nth(1 of ${part.page})` : ''}:${state.odd ? 'right' : 'left'}`
      pageRules.push(pageRule(selector, master, part.numbering))
    })
  }
  if (twoNumberings) pageRules.push('@page pecie-start:nth(1 of pecie-start) { counter-reset: page 1; }')

  function pageRule(selector: string, master: PageMasterDefinition, numbering: Numbering): string {
    const { size } = master
    const flow = master.zones.find((zone) => zone.blocks.some(({ kind }) => kind === 'toc' || kind === 'bibliography'))
    const margins = flow
      ? {
          top: flow.frame.y,
          left: flow.frame.x,
          right: size.width - flow.frame.x - flow.frame.width,
          bottom: size.height - flow.frame.y - flow.frame.height
        }
      : master.margins
    const under = layer(master, numbering, 'under')
    const over = layer(master, numbering, 'over')
    const none = 'content: none;'
    return [
      `@page ${selector} {`,
      `  size: ${mm(size.width)} ${mm(size.height)};`,
      `  margin: ${[margins.top, margins.right, margins.bottom, margins.left].map(mm).join(' ')};`,
      `  @top-left-corner { ${under ? `content: element(${under}); vertical-align: top; z-index: -1;` : none} }`,
      `  @top-right-corner { ${
        over
          ? `content: element(${over}); vertical-align: top; width: ${mm(size.width)}; margin-left: ${mm(margins.right - size.width)};`
          : none
      } }`,
      '}'
    ].join('\n')
  }

  /** Name of the running element with the zones of a page master, or undefined when it has none there. */
  function layer(master: PageMasterDefinition, numbering: Numbering, side: 'under' | 'over'): string | undefined {
    const zones = master.zones
      .filter((zone) => (zone.zIndex ?? 0) < 0 === (side === 'under'))
      .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0))
    const content = zones.map((zone) => zoneHtml(zone, numbering)).join('')
    if (!content) return undefined
    const name = `pecie-${master.id}-${numbering}-${side}`
    layers.set(
      name,
      `<div class="pecie-layer" style="position: running(${name}); width: ${mm(master.size.width)}; height: ${mm(master.size.height)}">${content}</div>`
    )
    return name
  }

  function zoneHtml(zone: ZoneDefinition, numbering: Numbering): string {
    const blocks = zone.blocks
      .map((block) => blockHtml(block, zone, numbering))
      .filter(Boolean)
      .join('')
    if (!blocks) return ''
    const { x, y, width, height } = zone.frame
    const grid =
      zone.layout === 'grid'
        ? `; display: grid; grid-template-columns: repeat(${zone.columns ?? 2}, minmax(0, 1fr)); column-gap: 2mm`
        : ''
    return `<div class="pecie-zone" style="left: ${mm(x)}; top: ${mm(y)}; width: ${mm(width)}; height: ${mm(height)}${grid}">${blocks}</div>`
  }

  function boundText(block: BlockDefinition): string {
    const binding = block.binding === undefined ? undefined : bindings.get(block.binding)
    return binding ? field(binding.source) || (binding.fallback ?? '') : (block.text ?? '')
  }

  function blockHtml(block: BlockDefinition, zone: ZoneDefinition, numbering: Numbering): string {
    const content = blockContent(block, numbering)
    if (content === undefined) return ''
    const css = blockCss(block, zone)
    return `<div class="pecie-block" style="${escapeHtml(css.join('; '))}">${content}</div>`
  }

  /** The inside of a block, or undefined when there is nothing to print. */
  function blockContent(block: BlockDefinition, numbering: Numbering): string | undefined {
    const text = boundText(block)
    switch (block.kind) {
      case 'text':
      case 'metadata':
        return text ? lines(text) : undefined
      case 'rich-text':
        return text ? richText(text) : undefined
      case 'image':
      case 'logo':
        return block.assetPath
          ? `<img src="${templateText(input.assetUrl(block.assetPath))}" alt="" style="object-fit: ${block.style?.fit ?? 'contain'}"/>`
          : undefined
      case 'line':
      case 'shape':
        return ''
      case 'signature':
        return `<div class="pecie-signature" style="border-top: ${lineStyle(block.style)}">${lines(text)}</div>`
      case 'qr':
        return text ? qrSvg(text, block.style?.color) : undefined
      case 'page-number':
        return lines(block.text || '{page}')
          .replace(/\{page\}/g, `<span class="pecie-page-${numbering}"></span>`)
          .replace(/\{pages\}/g, '<span class="pecie-pages"></span>')
      case 'running-header':
      case 'running-footer':
        return block.binding || block.text ? lines(text) || undefined : '<span class="pecie-chapter"></span>'
      case 'toc':
      case 'bibliography':
        // The text runs in the page area, which `pageRule` sets to the frame of the zone.
        return undefined
    }
  }

  const blocksOf = (kind: BlockDefinition['kind']): BlockDefinition[] =>
    [...new Set(parts.flatMap((part) => PAGE_STATES.map((state) => part.master(state))))].flatMap((master) =>
      (master?.zones ?? []).flatMap((zone) => zone.blocks.filter((block) => block.kind === kind))
    )
  const tocBlock = blocksOf('toc')[0]
  const tocTitle = tocBlock ? boundText(tocBlock) : ''
  const bibliographyBlock = blocksOf('bibliography')[0]
  const bibliographyTitle = bibliographyBlock ? boundText(bibliographyBlock) : ''
  const hasOwnTitle = exists('cover') || exists('title-page')

  const css = [
    ...(manifest.fonts ?? [])
      .filter((font) => font.embeddingAllowed)
      .map(
        (font) =>
          `@font-face { font-family: ${cssString(font.family)}; font-weight: ${font.weight ?? 400}; font-style: ${font.italic ? 'italic' : 'normal'}; src: url(${cssString(input.assetUrl(font.path))}); }`
      ),
    BASE_CSS,
    `#TOC a::after { content: leader('.') target-counter(attr(href url), page); }`,
    ...pageRules
  ].join('\n')

  const sheet = (page: string, role: PageMasterRole): string =>
    exists(role) ? `<div class="pecie-sheet" style="page: ${page}"></div>` : ''

  // One theme can suit several kinds of document. A project without a kind has no class.
  const kindClass = (DOCUMENT_KINDS as readonly string[]).includes(input.documentKind) ? ` class="pecie-kind-${input.documentKind}"` : ''

  const template = `<!DOCTYPE html>
<html lang="$lang$">
<head>
<meta charset="utf-8"/>
<title>$pagetitle$</title>
$for(author-meta)$
<meta name="author" content="$author-meta$"/>
$endfor$
$if(highlighting-css)$
<style>
$highlighting-css$
</style>
$endif$
$for(css)$
<link rel="stylesheet" href="$css$"/>
$endfor$
</head>
<body${kindClass}>
${[...layers.values()].join('\n')}
${sheet('pecie-cover', 'cover')}
${sheet('pecie-title', 'title-page')}
$if(toc)$
<nav id="TOC" role="doc-toc">
${tocTitle ? `<h1>${lines(tocTitle)}</h1>` : ''}
$table-of-contents$
</nav>
$endif$
<main>
${hasOwnTitle ? '' : '$if(title)$\n<header id="title-block-header">\n<h1 class="title">$title$</h1>\n$for(author)$\n<p class="author">$author$</p>\n$endfor$\n</header>\n$endif$'}
$body$
</main>
${sheet('pecie-back', 'back-matter')}
</body>
</html>
`

  return {
    css,
    template,
    toc: Boolean(input.toc || tocBlock),
    ...(bibliographyTitle ? { bibliographyTitle } : {})
  }
}

function blockCss(block: BlockDefinition, zone: ZoneDefinition): string[] {
  const { frame, style = {} } = block
  const css: string[] = []
  if (zone.layout === 'absolute') {
    css.push(`position: absolute; left: ${mm(frame?.x ?? 0)}; top: ${mm(frame?.y ?? 0)}`)
    css.push(`width: ${frame ? mm(frame.width) : '100%'}`)
    if (frame || block.kind === 'image' || block.kind === 'logo' || block.kind === 'shape')
      css.push(`height: ${frame ? mm(frame.height) : '100%'}`)
  } else {
    if (frame) css.push(`width: ${mm(frame.width)}; height: ${mm(frame.height)}`)
    if (style.spaceBefore) css.push(`margin-top: ${mm(style.spaceBefore)}`)
    // In a stack, the alignment also places a block narrower than its zone.
    if (frame && style.align === 'center') css.push('margin-left: auto; margin-right: auto')
    if (frame && style.align === 'right') css.push('margin-left: auto')
  }

  if (style.fontFamily) css.push(`font-family: ${cssString(style.fontFamily)}`)
  if (style.fontSize) css.push(`font-size: ${style.fontSize}pt`)
  if (style.fontWeight) css.push(`font-weight: ${style.fontWeight}`)
  if (style.italic) css.push('font-style: italic')
  if (style.lineHeight) css.push(`line-height: ${style.lineHeight}`)
  if (style.align) css.push(`text-align: ${style.align}`)
  if (style.color) css.push(`color: ${style.color}`)

  if (block.kind === 'line') {
    const vertical = frame !== undefined && frame.height > frame.width
    css.push(`${vertical ? 'border-left' : 'border-top'}: ${lineStyle(style)}`)
  } else {
    if (style.background) css.push(`background: ${style.background}`)
    if (block.kind !== 'signature' && (style.borderWidth || style.borderColor)) css.push(`border: ${lineStyle(style)}`)
  }
  return css
}

const lineStyle = (style: BlockStyle = {}): string =>
  `${mm(style.borderWidth ?? DEFAULT_LINE_WIDTH)} solid ${style.borderColor ?? style.color ?? '#000000'}`

const cssString = (value: string): string => `'${value.replace(/[\\']/g, '\\$&')}'`

/** Drawn with the quiet zone of four modules that readers need. */
function qrSvg(text: string, color = '#000000'): string | undefined {
  const modules = qrCode(text)
  if (!modules) return undefined
  const size = modules.length + 8
  const path = modules
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + 4} ${y + 4}h1v1h-1z` : '')))
    .join('')
  return `<svg viewBox="0 0 ${size} ${size}" width="100%" height="100%"><path d="${path}" fill="${color}"/></svg>`
}

const BASE_CSS = `body { margin: 0; }
.pecie-layer { position: relative; margin: 0; text-align: left; }
.pecie-zone { position: absolute; overflow: hidden; }
.pecie-block { box-sizing: border-box; overflow-wrap: break-word; }
.pecie-block img { display: block; width: 100%; height: 100%; }
.pecie-block svg { display: block; }
.pecie-signature { padding-top: 1mm; }
.pecie-page-decimal::before { content: counter(page); }
.pecie-page-lower-roman::before { content: counter(page, lower-roman); }
.pecie-pages::before { content: counter(pages); }
.pecie-chapter::before { content: string(pecie-chapter); }
.pecie-sheet { height: 0; break-after: page; }
#TOC { page: pecie-front; }
#TOC ul { margin: 0; padding: 0; list-style: none; }
#TOC ul ul { padding-left: 5mm; }
#TOC a { color: inherit; text-decoration: none; }
main { page: pecie-start; }
main > section.level1 { page: pecie-body; break-before: page; }
main > section.level1:first-child, main > header + section.level1 { page: pecie-start; break-before: auto; }
main > section.level1 > h1 { string-set: pecie-chapter content(); }
main > section.level1.appendix { page: pecie-appendix; }
main > section.level1:has(> h1 + #refs) { page: pecie-bibliography; }
#refs { page: pecie-bibliography; }`
