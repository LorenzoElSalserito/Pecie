/** Lower-case ASCII slug: accents dropped, every other run of non-alphanumerics becomes one dash. */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export type FrontmatterValue = string | boolean | string[]

/**
 * Parses the `key: value` lines of a frontmatter block. `true`/`false` become booleans; with
 * `lists`, `[a, b]` becomes a string array, otherwise it stays the raw string.
 */
export function parseFrontmatterBlock(block: string, options: { lists: false }): Record<string, string | boolean>
export function parseFrontmatterBlock(block: string, options?: { lists?: true }): Record<string, FrontmatterValue>
export function parseFrontmatterBlock(block: string, options: { lists?: boolean } = {}): Record<string, FrontmatterValue> {
  const lists = options.lists !== false
  const frontmatter: Record<string, FrontmatterValue> = {}
  for (const line of block
    .trim()
    .split('\n')
    .map((entry) => entry.trim())
    .filter(Boolean)) {
    const separatorIndex = line.indexOf(':')
    if (separatorIndex === -1) {
      continue
    }

    const key = line.slice(0, separatorIndex).trim()
    const rawValue = line.slice(separatorIndex + 1).trim()
    if (rawValue === 'true' || rawValue === 'false') {
      frontmatter[key] = rawValue === 'true'
    } else if (lists && rawValue.startsWith('[') && rawValue.endsWith(']')) {
      frontmatter[key] = rawValue
        .slice(1, -1)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    } else {
      frontmatter[key] = rawValue
    }
  }

  return frontmatter
}

/** The text between the first two `---` fences, or null when the document does not open with one. */
function frontmatterBlock(rawDocument: string): string | null {
  if (!rawDocument.startsWith('---')) {
    return null
  }
  const parts = rawDocument.split('---')
  return parts.length < 3 ? null : parts[1]
}

export function parseFrontmatter(rawDocument: string, options: { lists: false }): Record<string, string | boolean>
export function parseFrontmatter(rawDocument: string, options?: { lists?: true }): Record<string, FrontmatterValue>
export function parseFrontmatter(rawDocument: string, options: { lists?: boolean } = {}): Record<string, FrontmatterValue> {
  const block = frontmatterBlock(rawDocument)
  if (block === null) {
    return {}
  }
  return options.lists === false ? parseFrontmatterBlock(block, { lists: false }) : parseFrontmatterBlock(block)
}

export function stripFrontmatter(rawDocument: string): string {
  if (frontmatterBlock(rawDocument) === null) {
    return rawDocument
  }
  return rawDocument.split('---').slice(2).join('---').trimStart()
}
