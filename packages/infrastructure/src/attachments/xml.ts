import { DOMParser } from '@xmldom/xmldom'

/**
 * Small helpers over @xmldom/xmldom for the office and e-book readers. They match elements by local
 * name, so documents that bind the usual namespaces to unusual prefixes still read correctly.
 */

const ELEMENT_NODE = 1

/** Latin-1 entity names for code points 160–255, in order, as HTML defines them. */
const LATIN1_ENTITIES =
  'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'.split(' ')

const HTML_ENTITIES: ReadonlyMap<string, number> = new Map([
  ...LATIN1_ENTITIES.map((name, index) => [name, 160 + index] as const),
  ['OElig', 338], ['oelig', 339], ['Scaron', 352], ['scaron', 353], ['Yuml', 376], ['fnof', 402], ['circ', 710],
  ['tilde', 732], ['ensp', 8194], ['emsp', 8195], ['thinsp', 8201], ['zwnj', 8204], ['zwj', 8205], ['ndash', 8211],
  ['mdash', 8212], ['lsquo', 8216], ['rsquo', 8217], ['sbquo', 8218], ['ldquo', 8220], ['rdquo', 8221],
  ['bdquo', 8222], ['dagger', 8224], ['Dagger', 8225], ['bull', 8226], ['hellip', 8230], ['permil', 8240],
  ['prime', 8242], ['Prime', 8243], ['lsaquo', 8249], ['rsaquo', 8250], ['euro', 8364], ['trade', 8482]
])

/**
 * XHTML found in e-books often uses HTML named entities (`&nbsp;`, `&mdash;`) without declaring them.
 * An XML parser leaves them as literal text, so turn the known ones into numeric references first.
 */
export function replaceHtmlEntities(source: string): string {
  return source.replace(/&([a-zA-Z][a-zA-Z0-9]{1,8});/g, (match, name: string) => {
    const codePoint = HTML_ENTITIES.get(name)
    return codePoint === undefined ? match : `&#${codePoint};`
  })
}

export function parseXml(source: string): Document {
  const parser = new DOMParser({
    errorHandler: {
      warning: () => undefined,
      error: () => undefined,
      fatalError: (message: string) => {
        throw new Error(`Malformed XML: ${message}`)
      }
    }
  })
  return parser.parseFromString(source, 'text/xml')
}

export function localName(node: Node): string {
  const name = (node as Element).localName ?? node.nodeName
  return name.includes(':') ? name.slice(name.indexOf(':') + 1) : name
}

export function isElement(node: Node | null | undefined): node is Element {
  return Boolean(node) && node!.nodeType === ELEMENT_NODE
}

export function childElements(parent: Node, name?: string): Element[] {
  const result: Element[] = []
  for (let child = parent.firstChild; child; child = child.nextSibling) {
    if (isElement(child) && (!name || localName(child) === name)) {
      result.push(child)
    }
  }
  return result
}

export function firstChild(parent: Node, name: string): Element | null {
  return childElements(parent, name)[0] ?? null
}

/** All descendant elements with the given local name, in document order. */
export function descendants(parent: Node, name: string): Element[] {
  const result: Element[] = []
  const visit = (node: Node): void => {
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (isElement(child)) {
        if (localName(child) === name) {
          result.push(child)
        }
        visit(child)
      }
    }
  }
  visit(parent)
  return result
}

export function firstDescendant(parent: Node, name: string): Element | null {
  return descendants(parent, name)[0] ?? null
}

/** Attribute value by local name, whatever prefix the document uses. */
export function attribute(element: Element, name: string): string | null {
  const attributes = element.attributes
  for (let index = 0; index < attributes.length; index += 1) {
    const attr = attributes.item(index)
    if (attr && localName(attr) === name) {
      return attr.value
    }
  }
  return null
}

/** Attribute value by local name, only among prefixed attributes (`r:id` rather than a plain `id`). */
export function prefixedAttribute(element: Element, name: string): string | null {
  const attributes = element.attributes
  for (let index = 0; index < attributes.length; index += 1) {
    const attr = attributes.item(index)
    if (attr && attr.name.includes(':') && localName(attr) === name) {
      return attr.value
    }
  }
  return null
}

export function textContent(node: Node): string {
  return node.textContent ?? ''
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
