import { writePackArchive } from './archive'
import { sha256Hex } from './files'
import { PACK_MANIFEST_PATH, type PackManifestBase, type TemplatePackManifest } from './manifest'

export interface PackFileInput<Kind extends string = TemplatePackManifest['assets'][number]['kind']> {
  kind: Kind
  bytes: Uint8Array
}

/**
 * Builds a pack file from a manifest and its files: the asset list, with sizes and hashes, is computed from the
 * files, so it always matches them.
 */
export async function buildPackArchive<Manifest extends PackManifestBase = TemplatePackManifest>(
  manifest: Omit<Manifest, 'assets'>,
  files: Map<string, PackFileInput<Manifest['assets'][number]['kind']>>
): Promise<{ manifest: Manifest; archive: Uint8Array }> {
  const assets = []
  for (const [path, { kind, bytes }] of [...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    assets.push({ path, kind, sha256: await sha256Hex(bytes), size: bytes.byteLength })
  }
  const complete = { ...manifest, assets } as unknown as Manifest
  const contents = new Map([...files].map(([path, { bytes }]) => [path, bytes]))
  contents.set(PACK_MANIFEST_PATH, new TextEncoder().encode(`${JSON.stringify(complete, null, 2)}\n`))
  return { manifest: complete, archive: await writePackArchive(contents) }
}
