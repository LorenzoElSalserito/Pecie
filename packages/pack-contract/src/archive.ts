import { isSafePackPath, type PackIssue } from './validate'

/**
 * A pack file (`.pe-template`) is a gzip-compressed tar archive holding `pack.json` and the files it lists.
 * Readers take only regular files with safe paths: no links, no devices, nothing outside the pack.
 */

export const PACK_FILE_EXTENSION = '.pe-template'

export const PACK_ARCHIVE_LIMITS = {
  /** Compressed size of the whole pack. */
  maxArchiveBytes: 128 * 1024 * 1024,
  /** Uncompressed size of all files together. */
  maxTotalBytes: 256 * 1024 * 1024,
  maxFiles: 4096
} as const

export type PackArchiveResult =
  | { ok: true; files: Map<string, Uint8Array> }
  | { ok: false; issues: PackIssue[] }

const BLOCK = 512
const decoder = new TextDecoder()

async function transform(
  bytes: Uint8Array,
  stream: CompressionStream | DecompressionStream,
  limit: number
): Promise<Uint8Array | null> {
  const reader = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(stream).getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > limit) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  const result = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.byteLength
  }
  return result
}

function readString(block: Uint8Array, start: number, length: number): string {
  const field = block.subarray(start, start + length)
  const end = field.indexOf(0)
  return decoder.decode(end === -1 ? field : field.subarray(0, end))
}

function readOctal(block: Uint8Array, start: number, length: number): number {
  const text = readString(block, start, length).trim()
  return text === '' ? 0 : /^[0-7]+$/.test(text) ? parseInt(text, 8) : NaN
}

/** The `path` record of a pax extended header, used for names longer than the tar header allows. */
function paxPath(data: Uint8Array): string | undefined {
  const text = decoder.decode(data)
  let offset = 0
  while (offset < text.length) {
    const space = text.indexOf(' ', offset)
    const length = Number(text.slice(offset, space))
    if (space === -1 || !Number.isInteger(length) || length <= 0) return undefined
    const record = text.slice(space + 1, offset + length - 1)
    if (record.startsWith('path=')) return record.slice('path='.length)
    offset += length
  }
  return undefined
}

/** Reads a pack file into memory, refusing anything a pack must not contain. */
export async function readPackArchive(bytes: Uint8Array): Promise<PackArchiveResult> {
  const issue = (code: PackIssue['code'], path = '', detail?: string): PackArchiveResult => ({
    ok: false,
    issues: [detail === undefined ? { code, path } : { code, path, detail }]
  })
  if (bytes.byteLength > PACK_ARCHIVE_LIMITS.maxArchiveBytes) return issue('archive-too-large')
  let tar: Uint8Array | null
  try {
    tar = await transform(
      bytes,
      new DecompressionStream('gzip'),
      PACK_ARCHIVE_LIMITS.maxTotalBytes + 64 * BLOCK * 1024
    )
  } catch {
    return issue('not-an-archive')
  }
  if (!tar) return issue('archive-too-large')

  const files = new Map<string, Uint8Array>()
  let total = 0
  let longName: string | undefined
  for (let offset = 0; offset + BLOCK <= tar.byteLength; ) {
    const header = tar.subarray(offset, offset + BLOCK)
    if (header.every((byte) => byte === 0)) break
    const size = readOctal(header, 124, 12)
    const type = String.fromCharCode(header[156] || 48)
    const prefix = readString(header, 345, 155)
    const name =
      longName ?? (prefix ? `${prefix}/${readString(header, 0, 100)}` : readString(header, 0, 100))
    longName = undefined
    if (!Number.isFinite(size) || size < 0 || offset + BLOCK + size > tar.byteLength)
      return issue('not-an-archive')
    const data = tar.subarray(offset + BLOCK, offset + BLOCK + size)
    offset += BLOCK + Math.ceil(size / BLOCK) * BLOCK

    if (type === 'x') {
      longName = paxPath(data)
      continue
    }
    if (type === 'g' || type === '5') continue
    const path = name.replace(/^\.\//, '')
    if (type !== '0') return issue('not-a-regular-file', path)
    if (!isSafePackPath(path)) return issue('unsafe-path', path)
    if (files.has(path)) return issue('duplicate-path', path)
    total += size
    if (files.size + 1 > PACK_ARCHIVE_LIMITS.maxFiles || total > PACK_ARCHIVE_LIMITS.maxTotalBytes)
      return issue('archive-too-large')
    files.set(path, data.slice())
  }
  return { ok: true, files }
}

function writeString(block: Uint8Array, start: number, length: number, text: string): void {
  block.set(new TextEncoder().encode(text).subarray(0, length), start)
}

function writeOctal(block: Uint8Array, start: number, length: number, value: number): void {
  writeString(block, start, length, `${value.toString(8).padStart(length - 1, '0')}\0`)
}

function header(path: string, size: number, type: '0' | 'x'): Uint8Array {
  const block = new Uint8Array(BLOCK)
  writeString(block, 0, 100, path.length <= 100 ? path : path.slice(-100))
  writeOctal(block, 100, 8, 0o644)
  writeOctal(block, 108, 8, 0)
  writeOctal(block, 116, 8, 0)
  writeOctal(block, 124, 12, size)
  writeOctal(block, 136, 12, 0)
  block.fill(32, 148, 156)
  block[156] = type.charCodeAt(0)
  writeString(block, 257, 6, 'ustar\0')
  writeString(block, 263, 2, '00')
  const checksum = block.reduce((sum, byte) => sum + byte, 0)
  writeString(block, 148, 8, `${checksum.toString(8).padStart(6, '0')}\0 `)
  return block
}

function padded(data: Uint8Array): Uint8Array[] {
  const rest = data.byteLength % BLOCK
  return rest === 0 ? [data] : [data, new Uint8Array(BLOCK - rest)]
}

/**
 * Writes files into a pack file. The result depends only on the paths and bytes given: files are sorted by path
 * and carry no dates or owners, so the same pack produces the same file on every system.
 */
export async function writePackArchive(files: Map<string, Uint8Array>): Promise<Uint8Array> {
  const parts: Uint8Array[] = []
  for (const path of [...files.keys()].sort()) {
    if (!isSafePackPath(path)) throw new Error(`Unsafe path in pack: ${path}`)
    const data = files.get(path)!
    if (new TextEncoder().encode(path).byteLength > 100) {
      const record = ` path=${path}\n`
      let length = record.length + 1
      while (`${length}${record}`.length !== length) length = `${length}${record}`.length
      const pax = new TextEncoder().encode(`${length}${record}`)
      parts.push(header('PaxHeader', pax.byteLength, 'x'), ...padded(pax))
    }
    parts.push(header(path, data.byteLength, '0'), ...padded(data))
  }
  parts.push(new Uint8Array(BLOCK * 2))
  const tar = new Uint8Array(parts.reduce((sum, part) => sum + part.byteLength, 0))
  let offset = 0
  for (const part of parts) {
    tar.set(part, offset)
    offset += part.byteLength
  }
  const gzip = (await transform(tar, new CompressionStream('gzip'), Number.MAX_SAFE_INTEGER))!
  // The gzip header names the operating system that compressed the data; "unknown" keeps packs identical everywhere.
  gzip[9] = 255
  return gzip
}
