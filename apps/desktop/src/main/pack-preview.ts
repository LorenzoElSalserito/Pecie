import { app } from 'electron'
import { mkdtempSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { previewPackPdf, type ExportService, type PreviewPackPdfInput } from '@pecie/infrastructure'

type PackPreviewRequest = PreviewPackPdfInput | { problem: string }

/**
 * `pecie --pack-preview=<pack> --preview-source=<markdown> --preview-output=<pdf> [--preview-profile=<id>]`
 * exports a sample text with a pack and quits, without opening a window. Undefined for a normal start.
 */
export function readPackPreviewRequest(argv: readonly string[]): PackPreviewRequest | undefined {
  const option = (name: string): string | undefined =>
    argv.find((argument) => argument.startsWith(`--${name}=`))?.slice(name.length + 3) || undefined

  const packPath = option('pack-preview')
  if (!packPath && !argv.includes('--pack-preview')) return undefined
  const sourcePath = option('preview-source')
  const outputPath = option('preview-output')
  if (!packPath || !sourcePath || !outputPath)
    return { problem: 'Usage: pecie --pack-preview=<pack> --preview-source=<markdown> --preview-output=<pdf>' }
  return {
    packPath: resolve(packPath),
    sourcePath: resolve(sourcePath),
    outputPath: resolve(outputPath),
    profileId: option('preview-profile')
  }
}

export async function runPackPreview(
  request: PackPreviewRequest,
  exportService: ExportService,
  appVersion: string
): Promise<void> {
  // Electron writes into its data folder even without a window: keep it away from the real one.
  const userData = mkdtempSync(join(tmpdir(), 'pecie-pack-preview-app-'))
  app.setPath('userData', userData)
  app.disableHardwareAcceleration()
  let exitCode = 0
  try {
    if ('problem' in request) throw new Error(request.problem)
    await previewPackPdf(request, exportService, appVersion)
  } catch (error) {
    exitCode = 1
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  }
  await rm(userData, { recursive: true, force: true }).catch(() => undefined)
  app.exit(exitCode)
}
