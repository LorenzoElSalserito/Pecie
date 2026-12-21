import { canonicalPackManifestBytes, sha256Hex } from './files'
import type { PackManifestBase } from './manifest'

/** The file a publisher hands out so that readers can check its packs. It never travels inside a pack. */
export const PUBLISHER_KEY_FORMAT = 'pecie-publisher-key'
export const PUBLISHER_KEY_FORMAT_VERSION = 1
export const MAX_PUBLISHER_NAME_LENGTH = 120

export interface PublisherKeyFile {
  format: typeof PUBLISHER_KEY_FORMAT
  formatVersion: typeof PUBLISHER_KEY_FORMAT_VERSION
  /** Who the key belongs to, as readers will see it. */
  name: string
  algorithm: 'ed25519'
  /** The raw 32-byte public key, in Base64. */
  publicKey: string
}

export const PACK_SIGNATURE_STATUSES = ['unsigned', 'unknown-key', 'verified', 'invalid'] as const
export type PackSignatureStatus = (typeof PACK_SIGNATURE_STATUSES)[number]

const PUBLIC_KEY_BYTES = 32
const SIGNATURE_BYTES = 64

/** Decodes standard Base64 of exactly `length` bytes; anything else, including a sloppy encoding, is undefined. */
function decodeBase64(value: string, length: number): Uint8Array<ArrayBuffer> | undefined {
  let binary: string
  try {
    binary = atob(value)
  } catch {
    return undefined
  }
  if (binary.length !== length || btoa(binary) !== value) return undefined
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

export function isSignatureValue(value: string): boolean {
  return decodeBase64(value, SIGNATURE_BYTES) !== undefined
}

/** Reads a publisher key file. Undefined when it is not one, or when its name or key cannot be used. */
export function parsePublisherKey(
  value: unknown
): { name: string; publicKey: Uint8Array<ArrayBuffer> } | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const file = value as Record<string, unknown>
  if (
    file.format !== PUBLISHER_KEY_FORMAT ||
    file.formatVersion !== PUBLISHER_KEY_FORMAT_VERSION ||
    file.algorithm !== 'ed25519' ||
    typeof file.name !== 'string' ||
    typeof file.publicKey !== 'string'
  )
    return undefined
  const name = file.name.trim()
  // Control and formatting characters could make one name look like another.
  if (name === '' || name.length > MAX_PUBLISHER_NAME_LENGTH || /\p{C}/u.test(name)) return undefined
  const publicKey = decodeBase64(file.publicKey, PUBLIC_KEY_BYTES)
  return publicKey && { name, publicKey }
}

/** The id a signature names its key by: the SHA-256 of the raw public key, so it cannot stand for another key. */
export function publisherKeyId(publicKey: Uint8Array): Promise<string> {
  return sha256Hex(publicKey)
}

/** A key id in the short form people compare by eye: its first 128 bits, in groups of four. */
export function publisherKeyFingerprint(keyId: string): string {
  return (keyId.slice(0, 32).toUpperCase().match(/.{4}/g) ?? []).join(' ')
}

/**
 * Checks a pack's signature against a publisher's key. Without a key, or with a key other than the one the
 * signature names, the answer is `unknown-key`: nothing can be said about the signature itself.
 *
 * The signature covers the manifest, which lists the hash of every file, so together with `verifyPackFiles` it
 * vouches for the whole pack.
 */
export async function verifyPackSignature(
  manifest: PackManifestBase,
  publicKey?: Uint8Array
): Promise<PackSignatureStatus> {
  const { signature } = manifest
  if (!signature) return 'unsigned'
  if (!publicKey || (await publisherKeyId(publicKey)) !== signature.keyId) return 'unknown-key'
  const value = decodeBase64(signature.value, SIGNATURE_BYTES)
  if (signature.algorithm !== 'ed25519' || !value) return 'invalid'
  try {
    const { subtle } = globalThis.crypto
    const key = await subtle.importKey('raw', new Uint8Array(publicKey), 'Ed25519', false, ['verify'])
    const bytes = new Uint8Array(canonicalPackManifestBytes(manifest))
    return (await subtle.verify('Ed25519', key, value, bytes)) ? 'verified' : 'invalid'
  } catch {
    return 'invalid'
  }
}
