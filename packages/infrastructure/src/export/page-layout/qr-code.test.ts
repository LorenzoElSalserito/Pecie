import { createHash } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import { qrCode } from './qr-code'

const fingerprint = (code: boolean[][] | undefined): string =>
  createHash('sha256')
    .update((code ?? []).map((row) => row.map(Number).join('')).join('\n'))
    .digest('hex')
    .slice(0, 16)

describe('qrCode', () => {
  // The codes of all 40 versions were compared, module by module, with those of another encoder.
  it.each([
    ['A', 21, 'bc9009ae87ca68f1'],
    ['https://example.org/thesis/2026?id=42', 29, '7be10e32bc995604'],
    ['Università degli Studi – àèìòù €', 29, '44f73e78d9ec70ae'],
    ['Pecie-'.repeat(50), 69, '55457ccd6273b155'],
    ['Pecie-'.repeat(388), 177, '0fc00442784a5fb2']
  ])('encodes %#', (text, size, expected) => {
    const code = qrCode(text)
    expect(code).toHaveLength(size)
    expect(fingerprint(code)).toBe(expected)
  })

  it('gives up on texts too long for one code', () => {
    expect(qrCode('x'.repeat(2331))).toHaveLength(177)
    expect(qrCode('x'.repeat(2332))).toBeUndefined()
  })
})
