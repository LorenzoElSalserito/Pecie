/**
 * QR codes for page layouts: byte mode, error correction level M, versions 1 to 40 (ISO/IEC 18004).
 * Returns the modules row by row, true for dark ones, without the quiet zone.
 */

// Level M, by version: error correction codewords per block, and number of blocks.
const EC_PER_BLOCK = [
  10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28,
  28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28
]
const BLOCKS = [
  1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35,
  37, 38, 40, 43, 45, 47, 49
]
const LEVEL_M_BITS = 0

const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)
for (let i = 0, value = 1; i < 255; i += 1) {
  EXP[i] = value
  EXP[i + 255] = value
  LOG[value] = i
  value = (value << 1) ^ (value & 0x80 ? 0x11d : 0)
}

const multiply = (a: number, b: number): number => (a && b ? EXP[LOG[a]! + LOG[b]!]! : 0)

/** Modules left for data and error correction once the fixed patterns are drawn. */
function rawModules(version: number): number {
  let count = (16 * version + 128) * version + 64
  if (version >= 2) {
    const alignments = Math.floor(version / 7) + 2
    count -= (25 * alignments - 10) * alignments - 55
    if (version >= 7) count -= 36
  }
  return count
}

const totalCodewords = (version: number): number => Math.floor(rawModules(version) / 8)
const dataCodewords = (version: number): number =>
  totalCodewords(version) - EC_PER_BLOCK[version - 1]! * BLOCKS[version - 1]!

function errorCorrection(data: readonly number[], degree: number): number[] {
  let generator = [1]
  for (let i = 0; i < degree; i += 1) {
    const next = new Array<number>(generator.length + 1).fill(0)
    generator.forEach((value, index) => {
      next[index]! ^= value
      next[index + 1]! ^= multiply(value, EXP[i]!)
    })
    generator = next
  }
  const remainder = [...data, ...new Array<number>(degree).fill(0)]
  for (let i = 0; i < data.length; i += 1) {
    const factor = remainder[i]!
    generator.forEach((value, index) => {
      remainder[i + index]! ^= multiply(value, factor)
    })
  }
  return remainder.slice(data.length)
}

function encodeData(bytes: Uint8Array, version: number): number[] {
  const bits: number[] = []
  const push = (value: number, length: number): void => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1)
  }
  push(0b0100, 4)
  push(bytes.length, version < 10 ? 8 : 16)
  bytes.forEach((byte) => push(byte, 8))
  const capacity = dataCodewords(version) * 8
  push(0, Math.min(4, capacity - bits.length))
  while (bits.length % 8) bits.push(0)
  const codewords: number[] = []
  for (let i = 0; i < bits.length; i += 8) codewords.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  for (let pad = 0xec; codewords.length < dataCodewords(version); pad ^= 0xec ^ 0x11) codewords.push(pad)
  return codewords
}

/** Splits the data into blocks, adds error correction and interleaves everything. */
function interleave(data: number[], version: number): number[] {
  const count = BLOCKS[version - 1]!
  const degree = EC_PER_BLOCK[version - 1]!
  const short = Math.floor(data.length / count)
  const firstLong = count - (data.length % count)
  const blocks: number[][] = []
  for (let i = 0, start = 0; i < count; i += 1) {
    const length = short + (i >= firstLong ? 1 : 0)
    blocks.push(data.slice(start, start + length))
    start += length
  }
  const corrections = blocks.map((block) => errorCorrection(block, degree))
  const result: number[] = []
  for (let i = 0; i <= short; i += 1)
    for (const block of blocks) if (i < block.length) result.push(block[i]!)
  for (let i = 0; i < degree; i += 1) for (const block of corrections) result.push(block[i]!)
  return result
}

function alignmentPositions(version: number, size: number): number[] {
  if (version === 1) return []
  const count = Math.floor(version / 7) + 2
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2
  const positions = [6]
  for (let i = count - 2; i >= 0; i -= 1) positions.push(size - 7 - i * step)
  return positions
}

/** Appends a BCH remainder to `value`. */
function withRemainder(value: number, generator: number, length: number): number {
  let remainder = value << length
  for (let bit = 31 - Math.clz32(remainder); bit >= length; bit = 31 - Math.clz32(remainder))
    remainder ^= generator << (bit - length)
  return (value << length) | remainder
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
]

const FINDER_LIKE = ['10111010000', '00001011101']

function penalty(modules: boolean[][]): number {
  const size = modules.length
  let score = 0
  let dark = 0
  const lines = [
    ...modules.map((row) => row.map(Number).join('')),
    ...modules.map((_, x) => modules.map((row) => Number(row[x])).join(''))
  ]
  for (const line of lines) {
    for (const run of line.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2
    for (let i = 0; i + 11 <= size; i += 1) if (FINDER_LIKE.includes(line.slice(i, i + 11))) score += 40
  }
  modules.forEach((row, y) =>
    row.forEach((value, x) => {
      if (value) dark += 1
      const below = modules[y + 1]
      if (below && x + 1 < size && value === row[x + 1] && value === below[x] && value === below[x + 1]) score += 3
    })
  )
  return score + Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10
}

/** The QR code of a text, or undefined when it is too long for one. */
export function qrCode(text: string): boolean[][] | undefined {
  const bytes = new TextEncoder().encode(text)
  let version = 1
  while (version <= 40 && 4 + (version < 10 ? 8 : 16) + bytes.length * 8 > dataCodewords(version) * 8) version += 1
  if (version > 40) return undefined

  const size = version * 4 + 17
  const modules = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const set = (x: number, y: number, dark: boolean): void => {
    if (x < 0 || y < 0 || x >= size || y >= size) return
    modules[y]![x] = dark
    fixed[y]![x] = true
  }

  for (let i = 0; i < size; i += 1) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]] as const)
    for (let dy = -4; dy <= 4; dy += 1)
      for (let dx = -4; dx <= 4; dx += 1) {
        const distance = Math.max(Math.abs(dx), Math.abs(dy))
        set(cx + dx, cy + dy, distance !== 2 && distance !== 4)
      }
  const positions = alignmentPositions(version, size)
  for (const cy of positions)
    for (const cx of positions) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) continue
      for (let dy = -2; dy <= 2; dy += 1)
        for (let dx = -2; dx <= 2; dx += 1) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
    }
  if (version >= 7) {
    const bits = withRemainder(version, 0x1f25, 12)
    for (let i = 0; i < 18; i += 1) {
      const dark = ((bits >>> i) & 1) === 1
      set(size - 11 + (i % 3), Math.floor(i / 3), dark)
      set(Math.floor(i / 3), size - 11 + (i % 3), dark)
    }
  }
  const drawFormat = (mask: number): void => {
    const bits = withRemainder((LEVEL_M_BITS << 3) | mask, 0x537, 10) ^ 0x5412
    const bit = (i: number): boolean => ((bits >>> i) & 1) === 1
    for (let i = 0; i <= 5; i += 1) set(8, i, bit(i))
    set(8, 7, bit(6))
    set(8, 8, bit(7))
    set(7, 8, bit(8))
    for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i += 1) set(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i += 1) set(8, size - 15 + i, bit(i))
    set(8, size - 8, true)
  }
  drawFormat(0)

  const codewords = interleave(encodeData(bytes, version), version)
  let index = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let step = 0; step < size; step += 1) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - step : step
      for (const x of [right, right - 1]) {
        if (fixed[y]![x]) continue
        modules[y]![x] = (((codewords[index >>> 3] ?? 0) >>> (7 - (index & 7))) & 1) === 1
        index += 1
      }
    }
  }

  const data = modules.map((row) => [...row])
  const applyMask = (mask: number): void => {
    for (let y = 0; y < size; y += 1)
      for (let x = 0; x < size; x += 1)
        if (!fixed[y]![x]) modules[y]![x] = data[y]![x] !== MASKS[mask]!(x, y)
    drawFormat(mask)
  }
  let best = { mask: 0, score: Infinity }
  for (let mask = 0; mask < MASKS.length; mask += 1) {
    applyMask(mask)
    const score = penalty(modules)
    if (score < best.score) best = { mask, score }
  }
  applyMask(best.mask)
  return modules
}
