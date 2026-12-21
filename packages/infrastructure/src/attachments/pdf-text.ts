type PdfJsModule = typeof import('pdfjs-dist/legacy/build/pdf.mjs')

let pdfjsPromise: Promise<PdfJsModule> | null = null

/**
 * Loads pdf.js for the main process. Node has no Web Workers, so pdf.js runs its "fake worker" on the
 * main thread and, by default, imports `./pdf.worker.mjs` next to its own file: that file does not exist
 * once the main process is bundled. Registering the worker module on `globalThis.pdfjsWorker` makes
 * pdf.js use it directly, and makes the bundler include it.
 */
function loadPdfJs(): Promise<PdfJsModule> {
  pdfjsPromise ??= (async () => {
    const [pdfjs, worker] = await Promise.all([
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      import('pdfjs-dist/legacy/build/pdf.worker.mjs')
    ])
    ;(globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker
    return pdfjs
  })()
  return pdfjsPromise
}

/** Text of the first `maxPages` pages (all pages when omitted), pages separated by a blank line. */
export async function extractPdfText(data: Buffer, maxPages = Number.POSITIVE_INFINITY): Promise<string> {
  const pdfjs = await loadPdfJs()
  const document = await pdfjs.getDocument({
    data: new Uint8Array(data),
    useWorkerFetch: false,
    isEvalSupported: false,
    verbosity: 0
  }).promise

  try {
    const pageTexts: string[] = []
    const lastPage = Math.min(document.numPages, maxPages)
    for (let pageNumber = 1; pageNumber <= lastPage; pageNumber += 1) {
      const page = await document.getPage(pageNumber)
      const textContent = await page.getTextContent()
      pageTexts.push(
        textContent.items
          .map((item) => ('str' in item ? item.str : ''))
          .filter(Boolean)
          .join(' ')
      )
      page.cleanup()
    }
    return pageTexts.join('\n\n').trim()
  } finally {
    await document.destroy()
  }
}
