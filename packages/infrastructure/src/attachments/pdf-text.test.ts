import { afterEach, describe, expect, it, vi } from 'vitest'

/** A PDF whose pages all say `text`. */
function makePdf(text: string, pages = 1): Buffer {
  const content = `BT /F1 12 Tf 20 100 Td (${text}) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${'3 0 R '.repeat(pages)}] /Count ${pages} >>`,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ]
  let file = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = file.length
    file += `${index + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const start = file.length
  file += `xref\n0 6\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`
  return Buffer.from(`${file}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`, 'latin1')
}

describe('extractPdfText in the runtime of the app', () => {
  const { getBuiltinModule } = process

  afterEach(() => {
    process.getBuiltinModule = getBuiltinModule
    vi.resetModules()
  })

  it('reads a PDF where no browser drawing class exists', async () => {
    // Pecie's own Node: pdf.js cannot reach a package that would bring those classes.
    Reflect.deleteProperty(process, 'getBuiltinModule')
    for (const name of ['DOMMatrix', 'ImageData', 'Path2D']) Reflect.deleteProperty(globalThis, name)
    vi.resetModules()
    const { extractPdfText } = await import('./pdf-text')
    expect(await extractPdfText(makePdf('Lighthouse records'))).toBe('Lighthouse records')
  })

  it('lets the window have its turn between the pages', async () => {
    const { extractPdfText } = await import('./pdf-text')
    await extractPdfText(makePdf('Ready'))
    let turns = 0
    let beat = setImmediate(function next() {
      turns += 1
      beat = setImmediate(next)
    })
    const text = await extractPdfText(makePdf('Tides', 40), 40)
    clearImmediate(beat)
    expect(text.match(/Tides/g)).toHaveLength(40)
    expect(turns).toBeGreaterThanOrEqual(40)
  })
})
