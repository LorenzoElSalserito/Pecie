import { readPackArchive } from './archive'
import { validatePackStarters } from './binder-starter'
import { isPackCompatible, verifyPackFiles } from './files'
import { PACK_MANIFEST_PATH, type PackManifestBase, type TemplatePackManifest } from './manifest'
import type { PluginPackManifest } from './plugin-manifest'
import { validatePackManifest, validatePluginPackManifest, type PackIssue } from './validate'

export type PackInspection<Manifest extends PackManifestBase = TemplatePackManifest> =
  | {
      ok: true
      manifest: Manifest
      files: Map<string, Uint8Array>
      compatible: boolean
    }
  | { ok: false; issues: PackIssue[] }

/**
 * Everything a reader checks before using a pack file: the archive, the manifest, every listed file, the
 * project structures and, when a
 * Pecie version is given, whether the pack declares it works with that version.
 */
export async function inspectPackArchive(
  bytes: Uint8Array,
  pecieVersion?: string
): Promise<PackInspection> {
  const inspection = await inspectArchive<TemplatePackManifest>(bytes, validatePackManifest, pecieVersion)
  if (!inspection.ok) return inspection
  const issues = validatePackStarters(inspection.manifest, inspection.files)
  return issues.length > 0 ? { ok: false, issues } : inspection
}

/** The same checks for a plugin pack file. */
export function inspectPluginPackArchive(
  bytes: Uint8Array,
  pecieVersion?: string
): Promise<PackInspection<PluginPackManifest>> {
  return inspectArchive<PluginPackManifest>(bytes, validatePluginPackManifest, pecieVersion)
}

async function inspectArchive<Manifest extends PackManifestBase>(
  bytes: Uint8Array,
  validate: (value: unknown) => PackIssue[],
  pecieVersion?: string
): Promise<PackInspection<Manifest>> {
  const archive = await readPackArchive(bytes)
  if (!archive.ok) return archive
  const manifestBytes = archive.files.get(PACK_MANIFEST_PATH)
  if (!manifestBytes)
    return { ok: false, issues: [{ code: 'missing-manifest', path: PACK_MANIFEST_PATH }] }
  let parsed: unknown
  try {
    parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(manifestBytes))
  } catch {
    return { ok: false, issues: [{ code: 'invalid-json', path: PACK_MANIFEST_PATH }] }
  }
  const manifestIssues = validate(parsed)
  if (manifestIssues.length > 0) return { ok: false, issues: manifestIssues }
  const manifest = parsed as Manifest
  const fileIssues = await verifyPackFiles(manifest, {
    read: async (path) => archive.files.get(path),
    list: async () => [...archive.files.keys()]
  })
  if (fileIssues.length > 0) return { ok: false, issues: fileIssues }
  return {
    ok: true,
    manifest,
    files: archive.files,
    compatible: pecieVersion === undefined || isPackCompatible(manifest, pecieVersion)
  }
}
