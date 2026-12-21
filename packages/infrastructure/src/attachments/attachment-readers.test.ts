import { deflateRawSync } from 'node:zlib'

import { describe, expect, it } from 'vitest'

import { buildAttachmentPreview, extractAttachmentText } from './attachment-preview'
import { readEpub } from './epub-reader'
import { readOdt } from './odt-reader'
import { extractPdfText } from './pdf-text'
import { readOdp, readPptx } from './presentation-reader'
import { readRtfText } from './rtf-reader'
import { ATTACHMENT_SHEET_LIMITS } from '@pecie/schemas'

import { formatSerialDate, readDelimited, readOds, readXlsx } from './spreadsheet-reader'
import { resolveZipPath, ZipArchive, ZipFormatError } from './zip-archive'

type ZipFile = [name: string, content: string | Buffer]

/** Builds a ZIP archive: deflated entries by default, sizes written after the data when `dataDescriptor` is set. */
function makeZip(files: ZipFile[], options: { dataDescriptor?: boolean; stored?: boolean } = {}): Buffer {
  const localParts: Buffer[] = []
  const centralParts: Buffer[] = []
  let offset = 0
  for (const [name, content] of files) {
    const raw = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8')
    const data = options.stored ? raw : deflateRawSync(raw)
    const method = options.stored ? 0 : 8
    const flags = 0x0800 | (options.dataDescriptor ? 0x0008 : 0)
    const nameBytes = Buffer.from(name, 'utf8')

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(flags, 6)
    local.writeUInt16LE(method, 8)
    local.writeUInt32LE(0, 14)
    local.writeUInt32LE(options.dataDescriptor ? 0 : data.length, 18)
    local.writeUInt32LE(options.dataDescriptor ? 0 : raw.length, 22)
    local.writeUInt16LE(nameBytes.length, 26)
    const descriptor = Buffer.alloc(options.dataDescriptor ? 16 : 0)
    if (options.dataDescriptor) {
      descriptor.writeUInt32LE(0x08074b50, 0)
      descriptor.writeUInt32LE(data.length, 8)
      descriptor.writeUInt32LE(raw.length, 12)
    }
    localParts.push(local, nameBytes, data, descriptor)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(flags, 8)
    central.writeUInt16LE(method, 10)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt32LE(raw.length, 24)
    central.writeUInt16LE(nameBytes.length, 28)
    central.writeUInt32LE(offset, 42)
    centralParts.push(central, nameBytes)
    offset += 30 + nameBytes.length + data.length + descriptor.length
  }
  const centralDirectory = Buffer.concat(centralParts)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(centralDirectory.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...localParts, centralDirectory, end])
}

const OFFICE_NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:presentation="urn:oasis:names:tc:opendocument:xmlns:presentation:1.0"'

function makeMinimalPdf(text: string): Buffer {
  const stream = `BT\n/F1 18 Tf\n40 90 Td\n(${text}) Tj\nET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ]
  let body = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((object, index) => {
    offsets.push(body.length)
    body += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xref = body.length
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((value) => `${String(value).padStart(10, '0')} 00000 n \n`).join('')}`
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return Buffer.from(body, 'latin1')
}

describe('ZipArchive', () => {
  it('reads deflated entries, including archives that write sizes after the data', () => {
    for (const dataDescriptor of [false, true]) {
      const zip = ZipArchive.open(makeZip([['a/b.txt', 'hello zip'], ['c.xml', '<x/>']], { dataDescriptor }))
      expect(zip.readText('a/b.txt')).toBe('hello zip')
      expect(zip.readText('/c.xml')).toBe('<x/>')
      expect(zip.read('missing')).toBeNull()
    }
  })

  it('rejects files that are not ZIP archives', () => {
    expect(() => ZipArchive.open(Buffer.from('placeholder-epub'))).toThrow(ZipFormatError)
  })

  it('resolves relative targets against the source part folder', () => {
    expect(resolveZipPath('xl/workbook.xml', 'worksheets/sheet1.xml')).toBe('xl/worksheets/sheet1.xml')
    expect(resolveZipPath('OEBPS/text/ch1.xhtml', '../images/a%20b.png#x')).toBe('OEBPS/images/a b.png')
    expect(resolveZipPath('ppt/presentation.xml', '/ppt/slides/slide1.xml')).toBe('ppt/slides/slide1.xml')
  })
})

describe('spreadsheet readers', () => {
  it('reads xlsx sheets with shared, inline, boolean, numeric and date cells', () => {
    const buffer = makeZip([
      ['xl/workbook.xml', '<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Fonti" sheetId="1" r:id="rId1"/><sheet name="Vuoto" sheetId="2" r:id="rId2"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>'],
      ['xl/sharedStrings.xml', '<sst><si><t>Autore</t></si><si><r><t>Ros</t></r><r><t>si</t></r><rPh><t>x</t></rPh></si></sst>'],
      ['xl/styles.xml', '<styleSheet><numFmts><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="0.00&quot; d&quot;"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="165"/></cellXfs></styleSheet>'],
      ['xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>Nota</t></is></c></row><row r="3"><c r="A3" t="s"><v>1</v></c><c r="B3" s="1"><v>45000</v></c><c r="C3"><v>0.30000000000000004</v></c><c r="D3" t="b"><v>1</v></c><c r="E3" s="2"><v>2</v></c></row></sheetData></worksheet>'],
      ['xl/worksheets/sheet2.xml', '<worksheet><sheetData/></worksheet>']
    ])
    const sheets = readXlsx(buffer)
    expect(sheets.map((sheet) => sheet.name)).toEqual(['Fonti', 'Vuoto'])
    expect(sheets[0]!.rows).toEqual([
      ['Autore', '', 'Nota', '', ''],
      ['', '', '', '', ''],
      ['Rossi', '2023-03-15', '0.3', 'TRUE', '2']
    ])
    expect(sheets[0]!.truncated).toBe(false)
    expect(sheets[1]!.rows).toEqual([])
  })

  it('converts serial dates in both date systems', () => {
    expect(formatSerialDate(1, false)).toBe('1899-12-31')
    expect(formatSerialDate(61, false)).toBe('1900-03-01')
    expect(formatSerialDate(0, true)).toBe('1904-01-01')
    expect(formatSerialDate(45000.5, false)).toBe('2023-03-15 12:00')
  })

  it('reads ods tables, expanding repeats and dropping trailing empty cells', () => {
    const buffer = makeZip([
      ['content.xml', `<office:document-content ${OFFICE_NS}><office:body><office:spreadsheet><table:table table:name="Dati"><table:table-row><table:table-cell office:value-type="string"><text:p>Titolo</text:p></table:table-cell><table:table-cell table:number-columns-repeated="2" office:value-type="float" office:value="7"><text:p>7</text:p></table:table-cell><table:table-cell table:number-columns-repeated="1000"/></table:table-row><table:table-row table:number-rows-repeated="2"><table:table-cell office:value-type="date" office:date-value="2024-05-01"/></table:table-row><table:table-row table:number-rows-repeated="1048570"><table:table-cell/></table:table-row></table:table></office:spreadsheet></office:body></office:document-content>`]
    ])
    const [sheet] = readOds(buffer)
    expect(sheet!.name).toBe('Dati')
    expect(sheet!.rows).toEqual([
      ['Titolo', '7', '7'],
      ['2024-05-01', '', ''],
      ['2024-05-01', '', '']
    ])
    expect(sheet!.truncated).toBe(false)
  })

  it('parses quoted csv fields, detects semicolons and marks truncation', () => {
    const [sheet] = readDelimited('\uFEFFNome;Nota\n"Rossi, M.";"riga ""uno""\ne due"\n', 'csv')
    expect(sheet!.rows).toEqual([
      ['Nome', 'Nota'],
      ['Rossi, M.', 'riga "uno"\ne due']
    ])
    const long = Array.from({ length: ATTACHMENT_SHEET_LIMITS.rows + 5 }, (_, index) => `r${index}`).join('\n')
    const [big] = readDelimited(long, 'csv')
    expect(big!.rows).toHaveLength(ATTACHMENT_SHEET_LIMITS.rows)
    expect(big!.truncated).toBe(true)
  })
})

describe('document readers', () => {
  it('converts odt headings, styles, lists, tables, links and notes to html', () => {
    const content = `<office:document-content ${OFFICE_NS}><office:automatic-styles><style:style style:name="T1" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style><style:style style:name="T2" style:family="text" style:parent-style-name="T1"><style:text-properties fo:font-style="italic"/></style:style></office:automatic-styles><office:body><office:text><text:h text:outline-level="2">Capitolo</text:h><text:p>Un <text:span text:style-name="T2">punto</text:span><text:s text:c="2"/>e <text:a xlink:href="https://example.org">link</text:a><text:a xlink:href="javascript:alert(1)">x</text:a><text:note><text:note-citation>1</text:note-citation><text:note-body><text:p>Nota a piè</text:p></text:note-body></text:note>.</text:p><text:list><text:list-item><text:p>primo</text:p></text:list-item></text:list><table:table><table:table-header-rows><table:table-row><table:table-cell><text:p>A</text:p></table:table-cell></table:table-row></table:table-header-rows><table:table-row><table:table-cell><text:p>1 &lt; 2</text:p></table:table-cell></table:table-row></table:table></office:text></office:body></office:document-content>`
    const document = readOdt(makeZip([['content.xml', content]]))
    expect(document.htmlContent).toContain('<h2>Capitolo</h2>')
    expect(document.htmlContent).toContain('<strong><em>punto</em></strong>')
    expect(document.htmlContent).toContain('<a href="https://example.org">link</a>')
    expect(document.htmlContent).not.toContain('javascript')
    expect(document.htmlContent).toContain('<sup>1</sup>')
    expect(document.htmlContent).toContain('<li><p>Nota a piè</p></li>')
    expect(document.htmlContent).toContain('<ul><li><p>primo</p></li></ul>')
    expect(document.htmlContent).toContain('<tr><th><p>A</p></th></tr><tr><td><p>1 &lt; 2</p></td></tr>')
    expect(document.textContent.split('\n')).toEqual(['Capitolo', 'Un punto  e linkx.', 'primo', 'A', '1 < 2'])
  })

  it('reads slide titles and text from pptx and odp', () => {
    const pptx = makeZip([
      ['ppt/presentation.xml', '<p:presentation xmlns:p="p" xmlns:r="r"><p:sldIdLst><p:sldId id="257" r:id="rId3"/><p:sldId id="256" r:id="rId2"/></p:sldIdLst></p:presentation>'],
      ['ppt/_rels/presentation.xml.rels', '<Relationships><Relationship Id="rId2" Target="slides/slide1.xml"/><Relationship Id="rId3" Target="slides/slide2.xml"/></Relationships>'],
      ['ppt/slides/slide1.xml', '<p:sld xmlns:p="p" xmlns:a="a"><p:sp><p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>Uno</a:t></a:r></a:p></p:txBody></p:sp></p:sld>'],
      ['ppt/slides/slide2.xml', '<p:sld xmlns:p="p" xmlns:a="a"><p:sp><p:nvSpPr><p:nvPr><p:ph type="ctrTitle"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>Apertura</a:t></a:r></a:p></p:txBody></p:sp><p:sp><p:txBody><a:p><a:r><a:t>Pun</a:t></a:r><a:r><a:t>to</a:t></a:r></a:p><a:p/></p:txBody></p:sp></p:sld>']
    ])
    expect(readPptx(pptx)).toEqual([
      { title: 'Apertura', paragraphs: ['Punto'] },
      { title: 'Uno', paragraphs: [] }
    ])

    const odp = makeZip([
      ['content.xml', `<office:document-content ${OFFICE_NS}><office:body><office:presentation><draw:page draw:name="p1"><draw:frame presentation:class="title"><draw:text-box><text:p>Titolo</text:p></draw:text-box></draw:frame><draw:frame presentation:class="outline"><draw:text-box><text:list><text:list-item><text:p>voce</text:p></text:list-item></text:list></draw:text-box></draw:frame></draw:page></office:presentation></office:body></office:document-content>`]
    ])
    expect(readOdp(odp)).toEqual([{ title: 'Titolo', paragraphs: ['voce'] }])
  })

  it('reads epub chapters in spine order with toc titles, entities and embedded images', () => {
    const png = Buffer.from('89504e470d0a1a0a', 'hex')
    const epub = makeZip([
      ['mimetype', 'application/epub+zip'],
      ['META-INF/container.xml', '<container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>'],
      ['OEBPS/content.opf', '<package><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="c2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/><item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/><item id="img" href="img/a.png" media-type="image/png"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>'],
      ['OEBPS/nav.xhtml', '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol><li><a href="text/ch1.xhtml">Inizio&nbsp;</a></li><li><a href="text/ch2.xhtml#s">Fine</a></li></ol></nav></body></html>'],
      ['OEBPS/text/ch1.xhtml', '<html xmlns="http://www.w3.org/1999/xhtml"><head><style>p{}</style></head><body><p onclick="x()">Uno&mdash;due <a href="ch2.xhtml">avanti</a></p><script>alert(1)</script><img src="../img/a.png" alt="figura"/></body></html>'],
      ['OEBPS/text/ch2.xhtml', '<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Due</h1><p>Fine <a href="https://example.org">fonte</a></p></body></html>'],
      ['OEBPS/img/a.png', png]
    ])
    const book = readEpub(epub)
    expect(book.chapters.map((chapter) => chapter.title)).toEqual(['Inizio', 'Fine'])
    expect(book.chapters[0]!.htmlContent).toBe(`<p>Uno—due <a>avanti</a></p><img src="data:image/png;base64,${png.toString('base64')}" alt="figura">`)
    expect(book.chapters[1]!.htmlContent).toContain('<a href="https://example.org">fonte</a>')
    expect(book.textContent).toContain('Uno—due avanti')
  })

  it('extracts rtf body text without tables, fields or fallback characters', () => {
    // Backslashes doubled on purpose: control words such as 荤 must reach the reader as typed.
    const source =
      '{\\rtf1\\ansi\\ansicpg1252{\\fonttbl{\\f0 Times New Roman;}}{\\colortbl;\\red0\\green0\\blue0;}{\\*\\generator LibreOffice}' +
      "{\\info{\\title T}}\\pard Caff\\'e8 \\b forte\\b0\\par {\\field{\\*\\fldinst HYPERLINK \"https://x\"}{\\fldrslt link}}" +
      '\\line Euro \\u8364? e\\uc0  \\u8220 virgolette\\u8221\\par}'
    expect(readRtfText(source)).toBe('Caffè forte\nlink\nEuro € e “virgolette”')
  })

  it('extracts text from pdf files', async () => {
    await expect(extractPdfText(makeMinimalPdf('Reference PDF text'))).resolves.toContain('Reference PDF text')
  })
})

describe('buildAttachmentPreview', () => {
  const reader = (data: string | Buffer) => async () => (Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8'))

  it('reports a known format that cannot be read instead of calling it unsupported', async () => {
    await expect(buildAttachmentPreview('xlsx', reader('not a zip'))).resolves.toEqual({ kind: 'sheet', error: 'unreadable' })
    await expect(buildAttachmentPreview('epub', reader('placeholder-epub'))).resolves.toEqual({ kind: 'epub', error: 'unreadable' })
    await expect(buildAttachmentPreview('doc', reader('binary'))).resolves.toEqual({ kind: 'unsupported' })
  })

  it('returns images as data urls and pdfs with a text excerpt', async () => {
    const image = await buildAttachmentPreview('PNG', reader(Buffer.from([1, 2, 3])))
    expect(image).toEqual({ kind: 'image', imageDataUrl: 'data:image/png;base64,AQID' })
    const pdf = await buildAttachmentPreview('pdf', reader(makeMinimalPdf('Excerpt')))
    expect(pdf.kind).toBe('pdf')
    expect(pdf.textContent).toContain('Excerpt')
  })

  it('indexes spreadsheet and slide text for search', async () => {
    const text = await extractAttachmentText('csv', reader('Autore,Titolo\nRossi,Nebula'))
    expect(text).toContain('Rossi Nebula')
    await expect(extractAttachmentText('png', reader('x'))).resolves.toBe('')
  })
})
