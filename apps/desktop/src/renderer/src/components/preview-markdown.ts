import { Marked, type Tokens } from 'marked'

import { FONT_CLASS_PREFIX, markedBlockAtStart, markedSpanAtStart, parseWikiLink, type MarkedText } from '@pecie/domain'
import { FONT_CATALOG, fontFamilyStack } from '@pecie/schemas'

const WIKI_LINK_AT_START = /^\[\[([^\]|\n]+)(?:\|([^\]\n]*))?\]\]/

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

type WikiLinkToken = { type: 'wikiLink'; raw: string; target: string; label: string }
type MarkedToken = { type: 'markedSpan' | 'markedBlock'; raw: string; id: string; tokens: Tokens.Generic[] }

/**
 * Opening tag of a part of the text with its own font or a named style. A font the catalog lacks keeps the default;
 * a style gets its look from the stylesheet of the project's packs, so an unknown one is plain text.
 */
function markOpening(tag: 'span' | 'div', id: string): string {
  if (!id.startsWith(FONT_CLASS_PREFIX)) return `<${tag} class="pecie-style" data-style="${escapeHtml(id)}">`
  const fontId = id.slice(FONT_CLASS_PREFIX.length)
  const font = FONT_CATALOG.find((entry) => entry.id === fontId)
  const style = font ? ` style="font-family: ${escapeHtml(fontFamilyStack(font))}"` : ''
  return `<${tag} class="pecie-font" data-font="${escapeHtml(fontId)}"${style}>`
}

/**
 * Renders a page's Markdown for the preview. A `[[link]]` to a page of the project becomes a link
 * carrying that page's node id; a link to a title no page has is marked as missing. Parts of the
 * text given their own font (`[words]{.font-id}`, `::: {.font-id}`) are shown in that font, and named styles
 * (`[words]{.id}`) carry their id in `data-style`.
 *
 * @param pages lower-cased page title → binder node id
 * @param describeMissing the tooltip of a link whose page does not exist
 */
export function renderPreviewMarkdown(
  markdown: string,
  pages: ReadonlyMap<string, string>,
  describeMissing: (title: string) => string
): string {
  const marked = new Marked({
    breaks: true,
    gfm: true,
    extensions: [
      {
        name: 'markedBlock',
        level: 'block',
        start: (source: string) => {
          const index = source.search(/(^|\n)::: ?\{\./)
          return index === -1 ? undefined : index + (source[index] === '\n' ? 1 : 0)
        },
        tokenizer(source: string): MarkedToken | undefined {
          const match: MarkedText | undefined = markedBlockAtStart(source)
          return match && { type: 'markedBlock', raw: match.raw, id: match.id, tokens: this.lexer.blockTokens(match.body, []) }
        },
        renderer(token) {
          const { id, tokens } = token as unknown as MarkedToken
          return `${markOpening('div', id)}${this.parser.parse(tokens)}</div>\n`
        }
      },
      {
        name: 'markedSpan',
        level: 'inline',
        start: (source: string) => {
          const index = source.indexOf('[')
          return index === -1 ? undefined : index
        },
        tokenizer(source: string): MarkedToken | undefined {
          const match: MarkedText | undefined = markedSpanAtStart(source)
          return match && { type: 'markedSpan', raw: match.raw, id: match.id, tokens: this.lexer.inlineTokens(match.body) }
        },
        renderer(token) {
          const { id, tokens } = token as unknown as MarkedToken
          return `${markOpening('span', id)}${this.parser.parseInline(tokens)}</span>`
        }
      },
      {
        name: 'wikiLink',
        level: 'inline',
        start: (source: string) => {
          const index = source.indexOf('[[')
          return index === -1 ? undefined : index
        },
        tokenizer: (source: string): WikiLinkToken | undefined => {
          const match = WIKI_LINK_AT_START.exec(source)
          return match ? { type: 'wikiLink', raw: match[0], ...parseWikiLink(match) } : undefined
        },
        renderer: (token) => {
          const { target, label } = token as unknown as WikiLinkToken
          const nodeId = pages.get(target.toLocaleLowerCase())
          return nodeId
            ? `<a class="wiki-link" data-node-id="${escapeHtml(nodeId)}" href="#">${escapeHtml(label)}</a>`
            : `<span class="wiki-link wiki-link--missing" title="${escapeHtml(describeMissing(target))}">${escapeHtml(label)}</span>`
        }
      }
    ]
  })
  return marked.parse(markdown, { async: false })
}
