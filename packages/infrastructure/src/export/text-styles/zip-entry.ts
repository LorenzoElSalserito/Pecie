import { deflateRawSync, inflateRawSync } from 'node:zlib'

/**
 * Reads and replaces one file of a ZIP archive, which is what DOCX and ODT documents are. Every other file is
 * copied as it is. Throws on anything that is not a plain archive.
 */

const LOCAL_HEADER = 0x04034b50
const CENTRAL_HEADER = 0x02014b50
const END_OF_ARCHIVE = 0x06054b50
const DATA_DESCRIPTOR = 0x0008
const ENCRYPTED = 0x0001
const DEFLATE = 8
const MAX_ENTRY_BYTES = 32 * 1024 * 1024

type ZipEntry = { name: Buffer; flags: number; method: number; crc: number; size: number; data: Buffer }

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})

const crc32 = (bytes: Buffer): number =>
  (bytes.reduce((crc, byte) => CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0

function readEntries(archive: Buffer): ZipEntry[] {
  const signature = Buffer.alloc(4)
  signature.writeUInt32LE(END_OF_ARCHIVE)
  const end = archive.lastIndexOf(signature)
  if (end === -1) throw new Error('Not a ZIP archive.')
  const count = archive.readUInt16LE(end + 10)
  let offset = archive.readUInt32LE(end + 16)
  const entries: ZipEntry[] = []
  for (let index = 0; index < count; index += 1) {
    if (archive.readUInt32LE(offset) !== CENTRAL_HEADER) throw new Error('Damaged ZIP archive.')
    const flags = archive.readUInt16LE(offset + 8)
    if (flags & ENCRYPTED) throw new Error('Encrypted ZIP archive.')
    const nameLength = archive.readUInt16LE(offset + 28)
    const local = archive.readUInt32LE(offset + 42)
    if (archive.readUInt32LE(local) !== LOCAL_HEADER) throw new Error('Damaged ZIP archive.')
    const start = local + 30 + archive.readUInt16LE(local + 26) + archive.readUInt16LE(local + 28)
    const compressedSize = archive.readUInt32LE(offset + 20)
    if (start + compressedSize > archive.length) throw new Error('Damaged ZIP archive.')
    entries.push({
      name: archive.subarray(offset + 46, offset + 46 + nameLength),
      flags: flags & ~DATA_DESCRIPTOR,
      method: archive.readUInt16LE(offset + 10),
      crc: archive.readUInt32LE(offset + 16),
      size: archive.readUInt32LE(offset + 24),
      data: archive.subarray(start, start + compressedSize)
    })
    offset += 46 + nameLength + archive.readUInt16LE(offset + 30) + archive.readUInt16LE(offset + 32)
  }
  return entries
}

function writeEntries(entries: readonly ZipEntry[]): Buffer {
  const files: Buffer[] = []
  const directory: Buffer[] = []
  let offset = 0
  for (const { name, flags, method, crc, size, data } of entries) {
    // The fields both headers share, from the version needed to the length of the extra field.
    const common = Buffer.alloc(26)
    common.writeUInt16LE(20, 0)
    common.writeUInt16LE(flags, 2)
    common.writeUInt16LE(method, 4)
    common.writeUInt16LE(0x21, 8) // 1 January 1980, the first date the format can hold
    common.writeUInt32LE(crc, 10)
    common.writeUInt32LE(data.length, 14)
    common.writeUInt32LE(size, 18)
    common.writeUInt16LE(name.length, 22)
    const local = Buffer.alloc(4)
    local.writeUInt32LE(LOCAL_HEADER)
    files.push(local, common, name, data)
    const central = Buffer.alloc(6)
    central.writeUInt32LE(CENTRAL_HEADER)
    central.writeUInt16LE(20, 4)
    const rest = Buffer.alloc(14)
    rest.writeUInt32LE(offset, 10)
    directory.push(central, common, rest, name)
    offset += local.length + common.length + name.length + data.length
  }
  const directorySize = directory.reduce((sum, part) => sum + part.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(END_OF_ARCHIVE)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(directorySize, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...files, ...directory, end])
}

export function editZipEntry(archive: Buffer, name: string, edit: (text: string) => string): Buffer {
  const entries = readEntries(archive)
  const entry = entries.find((candidate) => candidate.name.toString('utf8') === name)
  if (!entry) throw new Error(`No ${name} in the archive.`)
  const contents =
    entry.method === DEFLATE ? inflateRawSync(entry.data, { maxOutputLength: MAX_ENTRY_BYTES }) : entry.data
  const edited = Buffer.from(edit(contents.toString('utf8')), 'utf8')
  entry.method = DEFLATE
  entry.crc = crc32(edited)
  entry.size = edited.length
  entry.data = deflateRawSync(edited)
  return writeEntries(entries)
}
