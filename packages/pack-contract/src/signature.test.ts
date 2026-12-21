import { describe, expect, it } from 'vitest'

import {
  canonicalPackManifestBytes,
  parsePublisherKey,
  publisherKeyFingerprint,
  publisherKeyId,
  validatePackManifest,
  verifyPackSignature,
  type TemplatePackManifest
} from './index'
import {
  SIGNATURE_VECTOR_CANONICAL,
  SIGNATURE_VECTOR_KEY,
  SIGNATURE_VECTOR_MANIFEST
} from './signature-vector'

const signature = SIGNATURE_VECTOR_MANIFEST.signature!
const { publicKey } = parsePublisherKey(SIGNATURE_VECTOR_KEY)!

function flipFirstBase64(value: string): string {
  return `${value.startsWith('A') ? 'B' : 'A'}${value.slice(1)}`
}

describe('pack signatures', () => {
  it('verifies the fixed vector, down to its canonical bytes and key id', async () => {
    expect(validatePackManifest(SIGNATURE_VECTOR_MANIFEST)).toEqual([])
    expect(new TextDecoder().decode(canonicalPackManifestBytes(SIGNATURE_VECTOR_MANIFEST))).toBe(
      SIGNATURE_VECTOR_CANONICAL
    )
    expect(await publisherKeyId(publicKey)).toBe(signature.keyId)
    expect(await verifyPackSignature(SIGNATURE_VECTOR_MANIFEST, publicKey)).toBe('verified')
  })

  it('refuses any change to the description, including one file hash, or to the signature', async () => {
    const [asset] = SIGNATURE_VECTOR_MANIFEST.assets
    const changed: TemplatePackManifest[] = [
      { ...SIGNATURE_VECTOR_MANIFEST, title: 'Another title' },
      { ...SIGNATURE_VECTOR_MANIFEST, publisher: { name: 'Someone else' } },
      { ...SIGNATURE_VECTOR_MANIFEST, assets: [{ ...asset, sha256: 'a'.repeat(64) }] },
      {
        ...SIGNATURE_VECTOR_MANIFEST,
        signature: { ...signature, value: flipFirstBase64(signature.value) }
      },
      { ...SIGNATURE_VECTOR_MANIFEST, signature: { ...signature, value: 'c2ln' } }
    ]
    for (const manifest of changed)
      expect(await verifyPackSignature(manifest, publicKey)).toBe('invalid')
  })

  it('says nothing about a signature made with a key it does not have', async () => {
    const otherKey = Uint8Array.from(publicKey, (byte) => byte ^ 1)
    const tampered = { ...SIGNATURE_VECTOR_MANIFEST, title: 'Another title' }
    expect(await verifyPackSignature(SIGNATURE_VECTOR_MANIFEST)).toBe('unknown-key')
    expect(await verifyPackSignature(tampered, otherKey)).toBe('unknown-key')
    // A signature cannot borrow the id of a known key: the id is worked out from the key itself.
    const borrowed = {
      ...tampered,
      signature: { ...signature, keyId: await publisherKeyId(otherKey) }
    }
    expect(await verifyPackSignature(borrowed, otherKey)).toBe('invalid')
    expect(await verifyPackSignature({ ...SIGNATURE_VECTOR_MANIFEST, signature: undefined }, publicKey)).toBe(
      'unsigned'
    )
  })

  it('refuses signatures of the wrong shape before anyone checks them', () => {
    const issues = validatePackManifest({
      ...SIGNATURE_VECTOR_MANIFEST,
      signature: { algorithm: 'ed25519', keyId: 'k1', value: 'c2ln' }
    })
    expect(issues.map(({ code, path }) => `${code} ${path}`)).toEqual([
      'invalid-signature /signature/keyId',
      'invalid-signature /signature/value'
    ])
  })

  it('reads publisher key files, and nothing that only looks like one', () => {
    expect(parsePublisherKey({ ...SIGNATURE_VECTOR_KEY, name: '  Ateneo ' })?.name).toBe('Ateneo')
    for (const change of [
      { format: 'pecie-template-pack' },
      { formatVersion: 2 },
      { algorithm: 'rsa' },
      { name: ' ' },
      { name: 'a'.repeat(121) },
      { name: 'Example\u202eytisrevinU' },
      { publicKey: 'c2hvcnQ=' },
      { publicKey: `${SIGNATURE_VECTOR_KEY.publicKey}\n` },
      { publicKey: 'not base64!' }
    ])
      expect(parsePublisherKey({ ...SIGNATURE_VECTOR_KEY, ...change })).toBeUndefined()
    expect(parsePublisherKey(null)).toBeUndefined()
  })

  it('shortens a key id to groups people can compare', () => {
    expect(publisherKeyFingerprint('0123456789abcdef'.repeat(4))).toBe(
      '0123 4567 89AB CDEF 0123 4567 89AB CDEF'
    )
  })
})
