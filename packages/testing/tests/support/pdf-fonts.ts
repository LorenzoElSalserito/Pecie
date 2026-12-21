import { inflateSync } from 'node:zlib'

/** Names of the fonts embedded in a PDF, read from its font dictionaries (plain or deflated). */
export function embeddedPdfFonts(bytes: Buffer): string[] {
  const names = new Set<string>()
  const scan = (text: string) => {
    for (const match of text.matchAll(/\/BaseFont\s*\/[A-Z]{6}\+([A-Za-z0-9-]+)/g)) {
      names.add(match[1] ?? '')
    }
  }
  scan(bytes.toString('latin1'))
  let at = 0
  while ((at = bytes.indexOf('stream', at)) !== -1) {
    let start = at + 6
    if (bytes[start] === 0x0d) start += 1
    if (bytes[start] === 0x0a) start += 1
    const end = bytes.indexOf('endstream', start)
    if (end === -1) break
    try {
      scan(inflateSync(bytes.subarray(start, end)).toString('latin1'))
    } catch {
      // not a deflated stream
    }
    at = end + 9
  }
  return [...names]
}
