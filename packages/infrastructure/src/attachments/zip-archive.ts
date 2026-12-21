import { inflateRawSync } from 'node:zlib'

/**
 * Minimal read-only ZIP reader for office and e-book containers (docx, xlsx, pptx, odt, ods, odp, epub).
 *
 * It walks the central directory instead of scanning local headers, so archives written with data
 * descriptors (sizes stored after the data, as many producers do) are read correctly. Only the
 * methods those formats use are supported: stored (0) and deflate (8).
 */

const END_OF_CENTRAL_DIRECTORY_SIGNATURE = 0x06054b50
const CENTRAL_DIRECTORY_SIGNATURE = 0x02014b50
const LOCAL_HEADER_SIGNATURE = 0x04034b50
const END_OF_CENTRAL_DIRECTORY_MIN_SIZE = 22
const MAX_COMMENT_LENGTH = 0xffff

/** Upper bound for one decompressed entry: guards against zip bombs. */
const MAX_ZIP_ENTRY_BYTES = 64 * 1024 * 1024
const MAX_ZIP_ENTRIES = 20_000

export class ZipFormatError extends Error {}

type ZipEntry = {
  name: string
  method: number
  compressedSize: number
  uncompressedSize: number
  localHeaderOffset: number
}

export class ZipArchive {
  private readonly entries: Map<string, ZipEntry>

  private constructor(
    private readonly buffer: Buffer,
    entries: ZipEntry[]
  ) {
    this.entries = new Map(entries.map((entry) => [entry.name, entry]))
  }

  public static open(buffer: Buffer): ZipArchive {
    return new ZipArchive(buffer, readCentralDirectory(buffer))
  }

  public names(): string[] {
    return [...this.entries.keys()]
  }

  public has(name: string): boolean {
    return this.entries.has(normalizeEntryName(name))
  }

  /** Returns the entry's bytes, or `null` when the archive has no such entry. */
  public read(name: string): Buffer | null {
    const entry = this.entries.get(normalizeEntryName(name))
    if (!entry) {
      return null
    }
    if (entry.uncompressedSize > MAX_ZIP_ENTRY_BYTES) {
      throw new ZipFormatError(`Entry ${entry.name} is too large to preview.`)
    }

    const offset = entry.localHeaderOffset
    if (offset + 30 > this.buffer.length || this.buffer.readUInt32LE(offset) !== LOCAL_HEADER_SIGNATURE) {
      throw new ZipFormatError(`Entry ${entry.name} has no valid local header.`)
    }
    const fileNameLength = this.buffer.readUInt16LE(offset + 26)
    const extraLength = this.buffer.readUInt16LE(offset + 28)
    const dataStart = offset + 30 + fileNameLength + extraLength
    const dataEnd = dataStart + entry.compressedSize
    if (dataEnd > this.buffer.length) {
      throw new ZipFormatError(`Entry ${entry.name} is truncated.`)
    }
    const data = this.buffer.subarray(dataStart, dataEnd)

    if (entry.method === 0) {
      return Buffer.from(data)
    }
    if (entry.method === 8) {
      return inflateRawSync(data, { maxOutputLength: MAX_ZIP_ENTRY_BYTES })
    }
    throw new ZipFormatError(`Entry ${entry.name} uses unsupported compression method ${entry.method}.`)
  }

  public readText(name: string): string | null {
    const data = this.read(name)
    return data ? data.toString('utf8').replace(/^\uFEFF/, '') : null
  }
}

function normalizeEntryName(name: string): string {
  return name.replace(/\\/g, '/').replace(/^\/+/, '')
}

function readCentralDirectory(buffer: Buffer): ZipEntry[] {
  const endOffset = findEndOfCentralDirectory(buffer)
  const entryCount = buffer.readUInt16LE(endOffset + 10)
  const directoryOffset = buffer.readUInt32LE(endOffset + 16)
  if (entryCount > MAX_ZIP_ENTRIES) {
    throw new ZipFormatError('Archive has too many entries.')
  }

  const entries: ZipEntry[] = []
  let offset = directoryOffset
  for (let index = 0; index < entryCount; index += 1) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== CENTRAL_DIRECTORY_SIGNATURE) {
      throw new ZipFormatError('Central directory is corrupt.')
    }
    const flags = buffer.readUInt16LE(offset + 8)
    const method = buffer.readUInt16LE(offset + 10)
    const compressedSize = buffer.readUInt32LE(offset + 20)
    const uncompressedSize = buffer.readUInt32LE(offset + 24)
    const fileNameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const localHeaderOffset = buffer.readUInt32LE(offset + 42)
    const rawName = buffer.subarray(offset + 46, offset + 46 + fileNameLength)
    // Bit 11 marks UTF-8 names; older producers use CP437, which matches UTF-8 for the ASCII names these formats use.
    const name = normalizeEntryName(rawName.toString(flags & 0x0800 ? 'utf8' : 'latin1'))

    if (!name.endsWith('/')) {
      entries.push({ name, method, compressedSize, uncompressedSize, localHeaderOffset })
    }
    offset += 46 + fileNameLength + extraLength + commentLength
  }
  return entries
}

function findEndOfCentralDirectory(buffer: Buffer): number {
  if (buffer.length < END_OF_CENTRAL_DIRECTORY_MIN_SIZE) {
    throw new ZipFormatError('File is not a ZIP archive.')
  }
  const lowestOffset = Math.max(0, buffer.length - END_OF_CENTRAL_DIRECTORY_MIN_SIZE - MAX_COMMENT_LENGTH)
  for (let offset = buffer.length - END_OF_CENTRAL_DIRECTORY_MIN_SIZE; offset >= lowestOffset; offset -= 1) {
    if (buffer.readUInt32LE(offset) === END_OF_CENTRAL_DIRECTORY_SIGNATURE) {
      return offset
    }
  }
  throw new ZipFormatError('File is not a ZIP archive.')
}

/** Resolves `target` against the folder of `base`, as package relationships and EPUB manifests require. */
export function resolveZipPath(base: string, target: string): string {
  const decoded = safeDecodeUri(target.split('#')[0] ?? '')
  if (decoded.startsWith('/')) {
    return normalizeEntryName(decoded)
  }
  const segments = base.split('/').slice(0, -1)
  for (const segment of decoded.split('/')) {
    if (segment === '..') {
      segments.pop()
    } else if (segment !== '.' && segment !== '') {
      segments.push(segment)
    }
  }
  return segments.join('/')
}

function safeDecodeUri(value: string): string {
  try {
    return decodeURI(value)
  } catch {
    return value
  }
}
