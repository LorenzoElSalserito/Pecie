/**
 * WeasyPrint draws a variable font at the weight a rule asks for, but spaces the letters with the widths of the font's
 * default weight, unless the weight is also given as a variation. This stylesheet repeats every `font-weight` that way:
 * same selectors, same order, so the same rule wins. It comes after the others, because `font` takes a variation away.
 */
export function fontWidthRules(stylesheets: readonly string[]): string {
  return `${BASE_RULES}${stylesheets.map((css) => readBlock(css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, ' '), 0).css).join('')}`
}

const axis = (weight: number): string => `font-variation-settings: 'wght' ${weight}`

/** The weights that no stylesheet of ours states: the defaults of a page, those Pandoc gives to code, and `style`. */
const BASE_RULES = [
  `html { ${axis(400)}; }`,
  `b, strong, th, h1, h2, h3, h4, h5, h6 { ${axis(700)}; }`,
  `${['al', 'an', 'cf', 'cv', 'er', 'im', 'in', 'kw', 'wa'].map((kind) => `code span.${kind}`).join(', ')} { ${axis(700)}; }`,
  ...[100, 200, 300, 400, 500, 600, 700, 800, 900, 'bold'].map(
    (weight) =>
      `[style*="font-weight: ${weight}"], [style*="font-weight:${weight}"] { ${axis(weight === 'bold' ? 700 : Number(weight))}; }`
  ),
  ''
].join('\n')

/** Reads up to the end of the block that starts at `start`, and gives back only its weights, as variations. */
function readBlock(css: string, start: number): { css: string; end: number } {
  let weight: string | undefined
  let variation: string | undefined
  let children = ''
  let from = start
  let position = start
  let parentheses = 0

  const declaration = (text: string): void => {
    const [, property, value] = /^\s*([\w-]+)\s*:\s*([\s\S]*?)\s*$/.exec(text) ?? []
    if (!property) return
    if (/^font-variation-settings$/i.test(property)) variation = `font-variation-settings: ${value}`
    else if (/^font-weight$/i.test(property)) weight = weightRule(value) ?? weight
    else if (/^font$/i.test(property)) weight = weightRule(value, true) ?? weight
  }

  while (position < css.length) {
    const character = css[position]
    if (character === '\\') position += 1
    else if (character === '"' || character === "'") position = endOfString(css, position)
    else if (character === '(') parentheses += 1
    else if (character === ')') parentheses = Math.max(0, parentheses - 1)
    else if (parentheses === 0 && character === ';') {
      declaration(css.slice(from, position))
      from = position + 1
    } else if (parentheses === 0 && character === '{') {
      const prelude = css.slice(from, position).trim()
      const block = readBlock(css, position + 1)
      if (block.css && !/^@font-face\b/i.test(prelude)) children += `${prelude} { ${block.css}}\n`
      position = block.end
      from = position + 1
    } else if (parentheses === 0 && character === '}') break
    position += 1
  }
  declaration(css.slice(from, position))
  const own = variation ?? weight
  return { css: `${own ? `${own}; ` : ''}${children}`, end: position }
}

function endOfString(css: string, start: number): number {
  let position = start + 1
  while (position < css.length && css[position] !== css[start]) position += css[position] === '\\' ? 2 : 1
  return position
}

/** `shorthand` is the value of `font`, which goes back to the normal weight when it names none. */
function weightRule(value: string, shorthand = false): string | undefined {
  const important = /!\s*important/i.test(value) ? ' !important' : ''
  const text = value.replace(/!\s*important/i, '').trim().toLowerCase()
  if (text === 'inherit') return `font-variation-settings: inherit${important}`
  // The size ends the part of `font` where a weight can be; a family may be called anything.
  const words = shorthand ? text.split(/\s+(?=[\d.]+(?:[a-z%]|$)|(?:x*-)?(?:small|large)\b|medium\b|calc\()/)[0] : text
  const weight = /(?:^|\s)(?:(\d{1,4})|bold(?:er)?|(normal|lighter|initial|unset))(?=\s|$)/.exec(words)
  if (weight?.[1]) return `${axis(Number(weight[1]))}${important}`
  if (weight) return `${axis(weight[2] ? 400 : 700)}${important}`
  return shorthand ? `${axis(400)}${important}` : undefined
}
