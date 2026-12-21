import path from 'node:path'

/** MIME types the viewer shows as images. SVG is safe here because it is only ever used as an `<img>` source. */
const IMAGE_MIME_TYPES: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  bmp: 'image/bmp',
  avif: 'image/avif',
  svg: 'image/svg+xml'
}

/** Largest single image sent to the renderer as a data URL. */
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024
/** Total image bytes embedded in one converted document (book chapters, ODT pictures). */
const MAX_EMBEDDED_IMAGE_BYTES = 40 * 1024 * 1024

/** Tracks how many image bytes a single conversion has embedded, so a picture-heavy book cannot flood the IPC payload. */
export class ImageBudget {
  private used = 0

  public take(size: number): boolean {
    if (this.used + size > MAX_EMBEDDED_IMAGE_BYTES) {
      return false
    }
    this.used += size
    return true
  }
}

export function imageMimeType(fileName: string): string | null {
  return IMAGE_MIME_TYPES[path.extname(fileName).slice(1).toLowerCase()] ?? null
}

/** Data URL for an image, or `null` when the type is not an image or the budget is spent. */
export function imageDataUrl(fileName: string, data: Buffer, budget?: ImageBudget): string | null {
  const mime = imageMimeType(fileName)
  if (!mime || data.length > MAX_IMAGE_BYTES || (budget && !budget.take(data.length))) {
    return null
  }
  return `data:${mime};base64,${data.toString('base64')}`
}
