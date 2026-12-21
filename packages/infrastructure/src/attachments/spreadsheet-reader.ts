import { ATTACHMENT_SHEET_LIMITS, type AttachmentSheet } from '@pecie/schemas'

import { attribute, childElements, descendants, firstChild, isElement, localName, parseXml, prefixedAttribute, textContent } from './xml'
import { resolveZipPath, ZipArchive, ZipFormatError } from './zip-archive'

/** Preview limits: the panel is for reading, not for working through a whole data set. */
const MAX_SHEET_ROWS = ATTACHMENT_SHEET_LIMITS.rows
const MAX_SHEET_COLUMNS = ATTACHMENT_SHEET_LIMITS.columns
const MAX_SHEETS = 50
/** ODS files often declare a million repeated empty rows or columns at the end of a sheet. */
const MAX_REPEAT = MAX_SHEET_ROWS + 1

class SheetBuilder {
  private readonly rows: string[][] = []
  private truncated = false

  public constructor(private readonly name: string) {}

  public set(rowIndex: number, columnIndex: number, value: string): void {
    if (rowIndex >= MAX_SHEET_ROWS || columnIndex >= MAX_SHEET_COLUMNS) {
      if (value !== '') {
        this.truncated = true
      }
      return
    }
    if (value === '') {
      return
    }
    while (this.rows.length <= rowIndex) {
      this.rows.push([])
    }
    const row = this.rows[rowIndex]!
    while (row.length < columnIndex) {
      row.push('')
    }
    row[columnIndex] = value
  }

  public markTruncated(): void {
    this.truncated = true
  }

  public build(): AttachmentSheet {
    const width = this.rows.reduce((max, row) => Math.max(max, row.length), 0)
    return {
      name: this.name,
      rows: this.rows.map((row) => [...row, ...new Array<string>(width - row.length).fill('')]),
      truncated: this.truncated
    }
  }
}

export function readSpreadsheetText(sheets: AttachmentSheet[]): string {
  return sheets
    .map((sheet) => [sheet.name, ...sheet.rows.map((row) => row.filter(Boolean).join(' '))].filter(Boolean).join('\n'))
    .join('\n\n')
}

// ── XLSX ──────────────────────────────────────────────────────────────────────

/** Built-in SpreadsheetML number formats that display dates or times. */
const BUILTIN_DATE_FORMATS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47])

export function readXlsx(buffer: Buffer): AttachmentSheet[] {
  const zip = ZipArchive.open(buffer)
  const workbookXml = zip.readText('xl/workbook.xml')
  if (!workbookXml) {
    throw new ZipFormatError('Workbook part is missing.')
  }
  const workbook = parseXml(workbookXml)
  const date1904 = descendants(workbook, 'workbookPr').some((element) => ['1', 'true'].includes(attribute(element, 'date1904') ?? ''))
  const relationships = readRelationships(zip, 'xl/_rels/workbook.xml.rels', 'xl/workbook.xml')
  const sharedStrings = readSharedStrings(zip)
  const dateStyles = readDateStyles(zip)

  const sheets: AttachmentSheet[] = []
  for (const sheetElement of descendants(workbook, 'sheet').slice(0, MAX_SHEETS)) {
    const name = attribute(sheetElement, 'name') ?? `Sheet ${sheets.length + 1}`
    const target = relationships.get(prefixedAttribute(sheetElement, 'id') ?? '')
    const sheetXml = target ? zip.readText(target) : null
    const builder = new SheetBuilder(name)
    if (sheetXml) {
      readXlsxSheet(parseXml(sheetXml), builder, sharedStrings, dateStyles, date1904)
    }
    sheets.push(builder.build())
  }
  return sheets
}

function readRelationships(zip: ZipArchive, relsPath: string, sourcePath: string): Map<string, string> {
  const xml = zip.readText(relsPath)
  const map = new Map<string, string>()
  if (!xml) {
    return map
  }
  for (const relationship of descendants(parseXml(xml), 'Relationship')) {
    const id = attribute(relationship, 'Id')
    const target = attribute(relationship, 'Target')
    if (id && target && attribute(relationship, 'TargetMode') !== 'External') {
      map.set(id, resolveZipPath(sourcePath, target))
    }
  }
  return map
}

function readSharedStrings(zip: ZipArchive): string[] {
  const xml = zip.readText('xl/sharedStrings.xml')
  if (!xml) {
    return []
  }
  return childElements(parseXml(xml).documentElement, 'si').map(readRichText)
}

/** Text of a shared or inline string: plain `<t>` or rich-text runs, without phonetic hints. */
function readRichText(element: Element): string {
  return descendants(element, 't')
    .filter((text) => !isInside(text, 'rPh', element))
    .map(textContent)
    .join('')
}

function isInside(node: Node, ancestorName: string, stop: Node): boolean {
  for (let parent = node.parentNode; parent && parent !== stop; parent = parent.parentNode) {
    if (localName(parent) === ancestorName) {
      return true
    }
  }
  return false
}

/** Indexes of cell styles (`cellXfs`) whose number format shows a date. */
function readDateStyles(zip: ZipArchive): Set<number> {
  const xml = zip.readText('xl/styles.xml')
  const result = new Set<number>()
  if (!xml) {
    return result
  }
  const styles = parseXml(xml)
  const customDateFormats = new Set<number>()
  for (const format of descendants(styles, 'numFmt')) {
    const id = Number(attribute(format, 'numFmtId'))
    if (isDateFormatCode(attribute(format, 'formatCode') ?? '')) {
      customDateFormats.add(id)
    }
  }
  const cellXfs = firstChild(styles.documentElement, 'cellXfs')
  if (!cellXfs) {
    return result
  }
  childElements(cellXfs, 'xf').forEach((xf, index) => {
    const id = Number(attribute(xf, 'numFmtId') ?? '0')
    if (BUILTIN_DATE_FORMATS.has(id) || customDateFormats.has(id)) {
      result.add(index)
    }
  })
  return result
}

function isDateFormatCode(code: string): boolean {
  // Drop quoted literals, escaped characters and bracketed sections ([Red], [$-410], [h]) before looking for date tokens.
  const bare = code.replace(/"[^"]*"/g, '').replace(/\\./g, '').replace(/\[[^\]]*\]/g, '')
  return /[dmyhs]/i.test(bare) && !/^[#0.,%\s]*$/.test(bare)
}

function readXlsxSheet(
  sheet: Document,
  builder: SheetBuilder,
  sharedStrings: string[],
  dateStyles: Set<number>,
  date1904: boolean
): void {
  const sheetData = descendants(sheet, 'sheetData')[0]
  if (!sheetData) {
    return
  }
  let nextRow = 0
  for (const row of childElements(sheetData, 'row')) {
    const rowIndex = Number(attribute(row, 'r') ?? nextRow + 1) - 1
    nextRow = rowIndex + 1
    if (rowIndex >= MAX_SHEET_ROWS) {
      builder.markTruncated()
      break
    }
    let nextColumn = 0
    for (const cell of childElements(row, 'c')) {
      const reference = attribute(cell, 'r')
      const columnIndex = reference ? columnIndexFromReference(reference) : nextColumn
      nextColumn = columnIndex + 1
      builder.set(rowIndex, columnIndex, readXlsxCell(cell, sharedStrings, dateStyles, date1904))
    }
  }
}

function readXlsxCell(cell: Element, sharedStrings: string[], dateStyles: Set<number>, date1904: boolean): string {
  const type = attribute(cell, 't') ?? 'n'
  if (type === 'inlineStr') {
    const inline = firstChild(cell, 'is')
    return inline ? readRichText(inline) : ''
  }
  const valueElement = firstChild(cell, 'v')
  const raw = valueElement ? textContent(valueElement) : ''
  if (raw === '') {
    return ''
  }
  switch (type) {
    case 's':
      return sharedStrings[Number(raw)] ?? ''
    case 'b':
      return raw === '1' ? 'TRUE' : 'FALSE'
    case 'str':
    case 'e':
    case 'd':
      return raw
    default: {
      const value = Number(raw)
      if (!Number.isFinite(value)) {
        return raw
      }
      if (dateStyles.has(Number(attribute(cell, 's') ?? '-1'))) {
        return formatSerialDate(value, date1904)
      }
      return formatNumber(value)
    }
  }
}

function columnIndexFromReference(reference: string): number {
  const letters = /^[A-Z]+/i.exec(reference)?.[0]?.toUpperCase() ?? 'A'
  let index = 0
  for (const letter of letters) {
    index = index * 26 + (letter.charCodeAt(0) - 64)
  }
  return index - 1
}

function formatNumber(value: number): string {
  // Spreadsheets store binary floats: 15 significant digits removes noise such as 0.30000000000000004.
  return String(Number.parseFloat(value.toPrecision(15)))
}

/** Converts a spreadsheet serial date to ISO text (date, plus time when there is one). */
export function formatSerialDate(serial: number, date1904: boolean): string {
  // 1900 system: day 1 is 1900-01-01 and day 60 is the fictitious 1900-02-29, hence the 1899-12-30 epoch.
  const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30)
  const milliseconds = Math.round(serial * 86_400_000)
  const date = new Date(epoch + milliseconds)
  if (Number.isNaN(date.getTime())) {
    return formatNumber(serial)
  }
  const iso = date.toISOString()
  const day = iso.slice(0, 10)
  const time = iso.slice(11, 19)
  if (Number.isInteger(serial) || time === '00:00:00') {
    return day
  }
  return serial < 1 ? time.replace(/:00$/, '') : `${day} ${time.replace(/:00$/, '')}`
}

// ── ODS ───────────────────────────────────────────────────────────────────────

export function readOds(buffer: Buffer): AttachmentSheet[] {
  const zip = ZipArchive.open(buffer)
  const contentXml = zip.readText('content.xml')
  if (!contentXml) {
    throw new ZipFormatError('Content part is missing.')
  }
  const content = parseXml(contentXml)
  const spreadsheet = descendants(content, 'spreadsheet')[0]
  if (!spreadsheet) {
    return []
  }
  return childElements(spreadsheet, 'table')
    .slice(0, MAX_SHEETS)
    .map((table, index) => {
      const builder = new SheetBuilder(attribute(table, 'name') ?? `Sheet ${index + 1}`)
      readOdsTable(table, builder)
      return builder.build()
    })
}

function readOdsTable(table: Element, builder: SheetBuilder): void {
  let rowIndex = 0
  for (const row of odsRows(table)) {
    const repeat = Math.min(Number(attribute(row, 'number-rows-repeated') ?? '1'), MAX_REPEAT)
    const values = readOdsRow(row)
    for (let copy = 0; copy < repeat; copy += 1) {
      if (rowIndex >= MAX_SHEET_ROWS) {
        if (values.some(Boolean)) {
          builder.markTruncated()
        }
        return
      }
      values.forEach((value, columnIndex) => builder.set(rowIndex, columnIndex, value))
      rowIndex += 1
    }
  }
}

/** Rows directly in the table or inside header-row and row-group wrappers. */
function odsRows(container: Element): Element[] {
  const rows: Element[] = []
  for (const child of childElements(container)) {
    const name = localName(child)
    if (name === 'table-row') {
      rows.push(child)
    } else if (name === 'table-header-rows' || name === 'table-rows' || name === 'table-row-group') {
      rows.push(...odsRows(child))
    }
  }
  return rows
}

function readOdsRow(row: Element): string[] {
  const values: string[] = []
  for (const cell of childElements(row)) {
    const name = localName(cell)
    if (name !== 'table-cell' && name !== 'covered-table-cell') {
      continue
    }
    const repeat = Math.min(Number(attribute(cell, 'number-columns-repeated') ?? '1'), MAX_SHEET_COLUMNS + 1)
    const value = readOdsCell(cell)
    for (let copy = 0; copy < repeat; copy += 1) {
      values.push(value)
    }
  }
  while (values.length > 0 && values[values.length - 1] === '') {
    values.pop()
  }
  return values
}

function readOdsCell(cell: Element): string {
  const paragraphs = childElements(cell, 'p').map(readOdfInlineText)
  if (paragraphs.length > 0) {
    return paragraphs.join('\n')
  }
  const valueType = attribute(cell, 'value-type')
  if (valueType === 'date') {
    return (attribute(cell, 'date-value') ?? '').replace('T00:00:00', '').replace('T', ' ')
  }
  if (valueType === 'boolean') {
    return (attribute(cell, 'boolean-value') ?? '').toUpperCase()
  }
  return attribute(cell, 'value') ?? ''
}

/** Text of an ODF paragraph, expanding `<text:s>`, `<text:tab>` and `<text:line-break>`. */
export function readOdfInlineText(node: Node): string {
  let result = ''
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (!isElement(child)) {
      result += child.nodeValue ?? ''
      continue
    }
    const name = localName(child)
    if (name === 's') {
      result += ' '.repeat(Math.min(Number(attribute(child, 'c') ?? '1'), 100))
    } else if (name === 'tab') {
      result += '\t'
    } else if (name === 'line-break') {
      result += '\n'
    } else if (name !== 'note' && name !== 'annotation') {
      result += readOdfInlineText(child)
    }
  }
  return result
}

// ── CSV / TSV ─────────────────────────────────────────────────────────────────

export function readDelimited(text: string, extension: string): AttachmentSheet[] {
  const source = text.replace(/^\uFEFF/, '')
  const delimiter = extension === 'tsv' ? '\t' : detectDelimiter(source)
  const builder = new SheetBuilder('')
  let rowIndex = 0
  let columnIndex = 0
  let field = ''
  let quoted = false

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]!
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
      continue
    }
    if (char === '"' && field === '') {
      quoted = true
    } else if (char === delimiter) {
      builder.set(rowIndex, columnIndex, field)
      field = ''
      columnIndex += 1
    } else if (char === '\n' || char === '\r') {
      builder.set(rowIndex, columnIndex, field)
      field = ''
      columnIndex = 0
      rowIndex += 1
      if (char === '\r' && source[index + 1] === '\n') {
        index += 1
      }
      if (rowIndex >= MAX_SHEET_ROWS) {
        if (source.slice(index + 1).trim() !== '') {
          builder.markTruncated()
        }
        return [builder.build()]
      }
    } else {
      field += char
    }
  }
  builder.set(rowIndex, columnIndex, field)
  return [builder.build()]
}

/** Comma unless the first line has more semicolons or tabs (common in European exports). */
function detectDelimiter(source: string): string {
  const firstLine = source.slice(0, source.search(/\r?\n|$/))
  const counts = [',', ';', '\t'].map((candidate) => [candidate, firstLine.split(candidate).length - 1] as const)
  return counts.reduce((best, current) => (current[1] > best[1] ? current : best))[0]
}
