/**
 * Allowlist sanitizer for documents shown in the reference panel (imported HTML, Word, OpenDocument,
 * e-book chapters). The document is parsed inert with DOMParser and rebuilt from allowed elements
 * only: scripts, styles, frames, forms, event handlers and inline styles never reach the page.
 * Unknown elements are unwrapped (their text is kept); external links open in the system browser
 * through the window-open handler, and images are limited to embedded data URLs.
 */

const ALLOWED_ELEMENTS = new Set([
  'a', 'abbr', 'article', 'aside', 'b', 'blockquote', 'br', 'caption', 'cite', 'code', 'dd', 'del', 'details',
  'dfn', 'div', 'dl', 'dt', 'em', 'figcaption', 'figure', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header',
  'hr', 'i', 'img', 'ins', 'kbd', 'li', 'main', 'mark', 'nav', 'ol', 'p', 'pre', 'q', 's', 'samp', 'section',
  'small', 'span', 'strong', 'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'time',
  'tr', 'u', 'ul', 'var'
])

/** Elements dropped together with their content. */
const DROPPED_ELEMENTS = new Set([
  'script', 'style', 'template', 'noscript', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'form',
  'input', 'button', 'select', 'textarea', 'option', 'audio', 'video', 'source', 'track', 'canvas', 'svg', 'math',
  'link', 'meta', 'base', 'head', 'title', 'dialog'
])

const ALLOWED_ATTRIBUTES: Readonly<Record<string, readonly string[]>> = {
  a: ['href', 'title'],
  img: ['src', 'alt', 'title'],
  td: ['colspan', 'rowspan'],
  th: ['colspan', 'rowspan', 'scope'],
  ol: ['start'],
  abbr: ['title'],
  time: ['datetime']
}
const GLOBAL_ATTRIBUTES = ['lang', 'dir']

const SAFE_LINK = /^(https?:|mailto:)/i
const SAFE_IMAGE = /^data:image\/(png|jpe?g|gif|webp|bmp|avif|svg\+xml);base64,/i

export function sanitizeHtml(html: string): DocumentFragment {
  const source = new DOMParser().parseFromString(html, 'text/html')
  const fragment = document.createDocumentFragment()
  copyChildren(source.body, fragment)
  return fragment
}

function copyChildren(from: Node, to: Node): void {
  for (let child = from.firstChild; child; child = child.nextSibling) {
    copyNode(child, to)
  }
}

function copyNode(node: Node, to: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    to.appendChild(document.createTextNode(node.nodeValue ?? ''))
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return
  }
  const element = node as Element
  const name = element.localName
  if (DROPPED_ELEMENTS.has(name)) {
    return
  }
  if (!ALLOWED_ELEMENTS.has(name)) {
    copyChildren(element, to)
    return
  }

  const clean = document.createElement(name)
  for (const attribute of [...GLOBAL_ATTRIBUTES, ...(ALLOWED_ATTRIBUTES[name] ?? [])]) {
    const value = element.getAttribute(attribute)
    if (value === null) continue
    if (attribute === 'href' && !SAFE_LINK.test(value.trim())) continue
    if (attribute === 'src' && !SAFE_IMAGE.test(value.trim())) continue
    clean.setAttribute(attribute, value)
  }
  if (name === 'a' && clean.hasAttribute('href')) {
    // A plain link would navigate the app window; `_blank` hands the URL to the system browser instead.
    clean.setAttribute('target', '_blank')
    clean.setAttribute('rel', 'noopener noreferrer')
  }
  if (name === 'img' && !clean.hasAttribute('src')) {
    const alt = element.getAttribute('alt')
    if (alt) to.appendChild(document.createTextNode(alt))
    return
  }
  copyChildren(element, clean)
  to.appendChild(clean)
}
