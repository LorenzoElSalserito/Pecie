import { readFile } from 'node:fs/promises'

/** The text of a PDF, one string per page. */
export async function readPdfPages(pdfPath: string): Promise<string[]> {
  const pdfjs = (await import('pdfjs-dist/legacy/build/pdf.mjs')) as {
    getDocument: (input: {
      data: Uint8Array
      disableFontFace?: boolean
      useSystemFonts?: boolean
      useWorker?: boolean
    }) => {
      promise: Promise<{
        numPages: number
        destroy: () => Promise<void>
        getPage: (pageNumber: number) => Promise<{
          getTextContent: () => Promise<{ items: Array<{ str?: string }> }>
        }>
      }>
    }
  }
  const bytes = await readFile(pdfPath)
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(bytes),
    disableFontFace: true,
    useSystemFonts: true,
    useWorker: false
  })
  const pdf = await loadingTask.promise
  const pages: string[] = []

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent()
      pages.push(content.items.map((item) => item.str ?? '').join(' '))
    }
  } finally {
    await pdf.destroy()
  }

  return pages
}
