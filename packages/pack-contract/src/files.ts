import { PACK_MANIFEST_PATH, type PackManifestBase } from './manifest'
import { satisfies } from './semver'
import type { PackIssue } from './validate'

/** How the checks reach a pack's files, whether it is a folder, an archive or files in memory. */
export interface PackFileSource {
  /** The file's bytes, or undefined when the pack has no such file. */
  read(path: string): Promise<Uint8Array | undefined>
  /** Every file path in the pack, when the source can list them. */
  list?(): Promise<string[]>
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  // A copy backed by a plain ArrayBuffer, which is what the digest accepts.
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new Uint8Array(bytes))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Checks that every listed asset is present with the declared size and hash, and, when the source can list its
 * files, that the pack holds nothing it does not declare.
 */
export async function verifyPackFiles(
  manifest: PackManifestBase,
  source: PackFileSource
): Promise<PackIssue[]> {
  const issues: PackIssue[] = []
  for (const asset of manifest.assets) {
    const bytes = await source.read(asset.path)
    if (!bytes) {
      issues.push({ code: 'missing-file', path: asset.path })
      continue
    }
    if (bytes.byteLength !== asset.size) {
      issues.push({ code: 'size-mismatch', path: asset.path, detail: String(bytes.byteLength) })
      continue
    }
    if ((await sha256Hex(bytes)) !== asset.sha256)
      issues.push({ code: 'hash-mismatch', path: asset.path })
  }
  if (source.list) {
    const declared = new Set([PACK_MANIFEST_PATH, ...manifest.assets.map((asset) => asset.path)])
    for (const path of await source.list()) {
      if (!declared.has(path)) issues.push({ code: 'undeclared-file', path })
    }
  }
  return issues
}

/** Whether the pack declares that it works with this Pecie version. */
export function isPackCompatible(manifest: PackManifestBase, pecieVersion: string): boolean {
  return satisfies(pecieVersion, manifest.compatibility.pecie)
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, entry]) => entry !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

/**
 * The bytes a pack signature covers: the manifest without its signature, with keys sorted and no whitespace, as
 * UTF-8. The same manifest always gives the same bytes, however it was formatted.
 */
export function canonicalPackManifestBytes(manifest: PackManifestBase): Uint8Array {
  return new TextEncoder().encode(canonicalJson({ ...manifest, signature: undefined }))
}
