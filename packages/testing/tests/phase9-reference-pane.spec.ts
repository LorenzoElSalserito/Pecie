import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { deflateRawSync } from 'node:zlib'

import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'

const appEntryPath = path.resolve(__dirname, '../../../apps/desktop/out/main/index.js')

/** ZIP with deflated entries and a central directory, as office and e-book files are written. */
function makeZip(files: Array<[string, string | Buffer]>): Buffer {
  const local: Buffer[] = []
  const central: Buffer[] = []
  let offset = 0
  for (const [name, content] of files) {
    const raw = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8')
    const data = deflateRawSync(raw)
    const nameBytes = Buffer.from(name, 'utf8')
    const header = Buffer.alloc(30)
    header.writeUInt32LE(0x04034b50, 0)
    header.writeUInt16LE(20, 4)
    header.writeUInt16LE(0x0800, 6)
    header.writeUInt16LE(8, 8)
    header.writeUInt32LE(data.length, 18)
    header.writeUInt32LE(raw.length, 22)
    header.writeUInt16LE(nameBytes.length, 26)
    local.push(header, nameBytes, data)
    const entry = Buffer.alloc(46)
    entry.writeUInt32LE(0x02014b50, 0)
    entry.writeUInt16LE(20, 4)
    entry.writeUInt16LE(20, 6)
    entry.writeUInt16LE(0x0800, 8)
    entry.writeUInt16LE(8, 10)
    entry.writeUInt32LE(data.length, 20)
    entry.writeUInt32LE(raw.length, 24)
    entry.writeUInt16LE(nameBytes.length, 28)
    entry.writeUInt32LE(offset, 42)
    central.push(entry, nameBytes)
    offset += 30 + nameBytes.length + data.length
  }
  const directory = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(directory.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...local, directory, end])
}

function makePdf(pages: string[]): Buffer {
  const objects: string[] = ['<< /Type /Catalog /Pages 2 0 R >>', '']
  const kids: string[] = []
  pages.forEach((text, index) => {
    const pageId = 4 + index * 2
    const stream = `BT /F1 20 Tf 60 700 Td (${text}) Tj ET`
    kids.push(`${pageId} 0 R`)
    objects[pageId - 1] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${pageId + 1} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`
    objects[pageId] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
  })
  objects[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} >>`
  objects[2] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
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

const ODF_NS =
  'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"'

async function writeFixtures(directory: string): Promise<string[]> {
  const files: Array<[string, string | Buffer]> = [
    ['source.pdf', makePdf(['Reference PDF first page', 'Reference PDF second page'])],
    [
      'data.xlsx',
      makeZip([
        ['xl/workbook.xml', '<workbook xmlns:r="r"><sheets><sheet name="Sources" sheetId="1" r:id="rId1"/><sheet name="Totals" sheetId="2" r:id="rId2"/></sheets></workbook>'],
        ['xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>'],
        ['xl/sharedStrings.xml', '<sst><si><t>Author</t></si><si><t>Rossi</t></si><si><t>Total words</t></si></sst>'],
        ['xl/worksheets/sheet1.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"><v>1999</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c></row></sheetData></worksheet>'],
        ['xl/worksheets/sheet2.xml', '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>2</v></c><c r="B1"><v>84000</v></c></row></sheetData></worksheet>']
      ])
    ],
    [
      'chapter.odt',
      makeZip([
        ['content.xml', `<office:document-content ${ODF_NS}><office:body><office:text><text:h text:outline-level="1">Odt heading</text:h><text:p>Odt paragraph body.</text:p></office:text></office:body></office:document-content>`]
      ])
    ],
    [
      'book.epub',
      makeZip([
        ['META-INF/container.xml', '<container><rootfiles><rootfile full-path="OPS/book.opf"/></rootfiles></container>'],
        ['OPS/book.opf', '<package><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="b.xhtml" media-type="application/xhtml+xml"/><item id="toc" href="toc.ncx" media-type="application/x-dtbncx+xml"/></manifest><spine toc="toc"><itemref idref="a"/><itemref idref="b"/></spine></package>'],
        ['OPS/toc.ncx', '<ncx><navMap><navPoint><navLabel><text>Opening</text></navLabel><content src="a.xhtml"/></navPoint><navPoint><navLabel><text>Closing</text></navLabel><content src="b.xhtml"/></navPoint></navMap></ncx>'],
        ['OPS/a.xhtml', '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>First chapter text.</p></body></html>'],
        ['OPS/b.xhtml', '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Second chapter text.</p></body></html>']
      ])
    ],
    [
      'page.html',
      '<h1>Saved page</h1><img src="missing.png" onerror="window.__pecieInjected = 1"><script>window.__pecieInjected = 2</script>' +
        '<p style="color:red">Body <a href="javascript:window.__pecieInjected = 3">bad link</a> <a href="https://example.org/">good link</a></p>'
    ],
    ['list.csv', 'Name;Year\n"Bianchi, A.";2004\n'],
    ['broken.xlsx', 'this is not a spreadsheet']
  ]
  const paths: string[] = []
  for (const [name, content] of files) {
    const target = path.join(directory, name)
    await writeFile(target, content)
    paths.push(target)
  }
  return paths
}

async function launch(): Promise<{ app: ElectronApplication; page: Page; home: string; fixtures: string[] }> {
  const home = await mkdtemp(path.join(tmpdir(), 'pecie-e2e-reference-'))
  const appData = path.join(home, '.pecie')
  const workspace = path.join(home, 'workspace')
  const sources = path.join(home, 'sources')
  await mkdir(appData, { recursive: true })
  await mkdir(workspace, { recursive: true })
  await mkdir(sources, { recursive: true })
  await writeFile(
    path.join(appData, 'app-settings.json'),
    JSON.stringify({
      workspaceDirectory: workspace,
      locale: 'en-US',
      theme: 'light',
      fontPreference: 'classic',
      uiZoom: 100,
      recentProjectPaths: [],
      archivedProjectPaths: [],
      authorProfile: { name: 'Reference Tester', role: 'writer', preferredLanguage: 'en-US' },
      onboardingCompleted: true
    }),
    'utf8'
  )
  const fixtures = await writeFixtures(sources)
  const app = await electron.launch({
    args: ['--no-sandbox', '--lang=en-US', appEntryPath],
    env: { ...process.env, ELECTRON_DISABLE_SANDBOX: '1', HOME: home }
  })
  let page: Page | undefined
  for (let attempt = 0; attempt < 60 && !page; attempt += 1) {
    page = (await app.windows()).find((entry) => !entry.url().startsWith('data:text/html'))
    if (!page) await new Promise((resolve) => setTimeout(resolve, 500))
  }
  if (!page) throw new Error('Main renderer window did not appear.')
  await page.waitForLoadState('domcontentloaded')
  return { app, page, home, fixtures }
}

async function openAttachment(page: Page, name: string): Promise<void> {
  await page.locator('.binder-attachments__item', { hasText: name }).click()
  await expect(page.getByTestId('reference-pane').getByRole('heading', { name })).toBeVisible()
}

test.describe('Reference panel beside the editor', () => {
  test('shows each attachment format next to the editor and keeps the editor usable', async () => {
    test.setTimeout(180_000)
    const { app, page, home, fixtures } = await launch()
    try {
      await page.setViewportSize({ width: 1400, height: 900 })
      await page.getByLabel('Project title').fill('Reference Panel')
      await page.getByRole('radio', { name: /^Custom Blank/ }).click()
      await page.getByRole('button', { name: 'Start writing' }).click()
      await page.getByRole('button', { name: 'Show structure' }).click()
      await page.getByRole('treeitem').filter({ hasText: /Scheda progetto|Project sheet|Introduzione|Introduction/ }).first().click()

      await app.evaluate(({ dialog }, files) => {
        dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: files })) as typeof dialog.showOpenDialog
      }, fixtures)
      await page.getByRole('button', { name: 'Import document' }).first().click()
      await expect(page.locator('.binder-attachments__item')).toHaveCount(fixtures.length)

      const pane = page.getByTestId('reference-pane')

      // PDF: pages drawn on canvas, selectable text layer, page navigation and zoom.
      await openAttachment(page, 'source.pdf')
      const pages = pane.getByTestId('pdf-viewer-pages')
      await expect(pages.locator('.pdf-view__page canvas').first()).toBeVisible()
      await expect(pages.locator('.textLayer').first()).toContainText('Reference PDF first page')
      await expect(pane.getByText('/ 2')).toBeVisible()
      await pane.getByRole('button', { name: 'Next page' }).click()
      await expect(pane.getByLabel('Page number')).toHaveValue('2')
      await expect(pages.locator('.textLayer').filter({ hasText: 'Reference PDF second page' })).toBeVisible()
      await expect(pane.getByRole('button', { name: 'Fit width' })).toHaveAttribute('aria-pressed', 'true')
      await pane.getByRole('button', { name: 'Zoom in' }).click()
      await expect(pane.getByRole('button', { name: 'Fit width' })).toHaveAttribute('aria-pressed', 'false')

      // The panel sits to the right of the editor, which keeps taking input.
      const editorBox = await page.locator('.editor-surface').boundingBox()
      const paneBox = await pane.boundingBox()
      expect(editorBox && paneBox && paneBox.x >= editorBox.x + editorBox.width).toBeTruthy()
      await page.locator('.monaco-editor').first().click()
      await page.keyboard.press(process.platform === 'darwin' ? 'Meta+a' : 'Control+a')
      await page.keyboard.press('Backspace')
      await page.keyboard.type('Written beside the reference.')
      await expect(page.locator('.monaco-editor .view-lines').first()).toContainText('Written beside the reference.')

      // Spreadsheet: one tab per sheet, cells as a table.
      await openAttachment(page, 'data.xlsx')
      await expect(pane.getByRole('tab', { name: 'Sources' })).toHaveAttribute('aria-selected', 'true')
      await expect(pane.getByRole('cell', { name: 'Rossi' })).toBeVisible()
      await pane.getByRole('tab', { name: 'Totals' }).click()
      await expect(pane.getByRole('cell', { name: '84000' })).toBeVisible()

      // CSV with semicolons and quoted commas.
      await openAttachment(page, 'list.csv')
      await expect(pane.getByRole('cell', { name: 'Bianchi, A.' })).toBeVisible()

      // OpenDocument text keeps its heading structure.
      await openAttachment(page, 'chapter.odt')
      await expect(pane.locator('.reference-document').getByRole('heading', { name: 'Odt heading' })).toBeVisible()
      await expect(pane.getByText('Odt paragraph body.')).toBeVisible()

      // E-book: chapters from the table of contents.
      await openAttachment(page, 'book.epub')
      await expect(pane.getByText('First chapter text.')).toBeVisible()
      await expect(pane.getByLabel('Chapter', { exact: true })).toHaveValue('0')
      await pane.getByRole('button', { name: 'Next chapter' }).click()
      await expect(pane.getByText('Second chapter text.')).toBeVisible()
      await expect(pane.getByLabel('Chapter', { exact: true }).locator('option')).toHaveText(['Opening', 'Closing'])

      // HTML is sanitized: no scripts, no handlers, no javascript: links; external links open outside.
      await openAttachment(page, 'page.html')
      await expect(pane.getByRole('heading', { name: 'Saved page' })).toBeVisible()
      await page.waitForTimeout(500)
      expect(await page.evaluate(() => (window as { __pecieInjected?: number }).__pecieInjected)).toBeUndefined()
      await expect(pane.locator('script, [onerror], [style]')).toHaveCount(0)
      await expect(pane.getByText('bad link')).not.toHaveAttribute('href', /.*/)
      await expect(pane.getByRole('link', { name: 'good link' })).toHaveAttribute('target', '_blank')

      // A damaged file says so and offers the system app.
      await openAttachment(page, 'broken.xlsx')
      await expect(pane.getByText('This file could not be read.', { exact: false })).toBeVisible()
      await expect(pane.getByRole('button', { name: 'Open in default app' }).first()).toBeVisible()

      await pane.getByRole('button', { name: 'Close reference document' }).click()
      await expect(pane).toHaveCount(0)
    } finally {
      await app.close()
      await rm(home, { recursive: true, force: true })
    }
  })

  test('becomes a drawer over the editor in a narrow window', async () => {
    const { app, page, home, fixtures } = await launch()
    try {
      await page.setViewportSize({ width: 900, height: 760 })
      await page.getByLabel('Project title').fill('Reference Narrow')
      await page.getByRole('radio', { name: /^Custom Blank/ }).click()
      await page.getByRole('button', { name: 'Start writing' }).click()
      await page.getByRole('button', { name: 'Show structure' }).click()
      await app.evaluate(({ dialog }, files) => {
        dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: files })) as typeof dialog.showOpenDialog
      }, [fixtures[0]])
      await page.getByRole('button', { name: 'Import document' }).first().click()
      await openAttachment(page, 'source.pdf')
      const pane = page.getByTestId('reference-pane')
      expect(await pane.evaluate((element) => getComputedStyle(element).position)).toBe('absolute')
      const hasHorizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      expect(hasHorizontalScroll).toBe(false)
    } finally {
      await app.close()
      await rm(home, { recursive: true, force: true })
    }
  })

  test('a source opened in a narrow window is not covered, and closes whatever its name', async () => {
    const { app, page, home } = await launch()
    try {
      await page.setViewportSize({ width: 800, height: 600 })
      await page.getByLabel('Project title').fill('Reference Narrow')
      await page.getByRole('radio', { name: /^Custom Blank/ }).click()
      await page.getByRole('button', { name: 'Start writing' }).click()
      const [binder, context] = ['.workspace-binder', '.workspace-context'].map((panel) => page.locator(panel))

      // One drawer at a time.
      await page.getByRole('button', { name: 'Show structure' }).click()
      await expect(binder).not.toHaveClass(/--collapsed/)
      await page.getByRole('button', { name: 'Show context' }).click()
      await expect(context).not.toHaveClass(/--collapsed/)
      await expect(binder).toHaveClass(/--collapsed/)
      await page.getByRole('button', { name: 'Show structure' }).click()
      await expect(context).toHaveClass(/--collapsed/)

      const name = `${'register of tides and berths in the old harbour '.repeat(3).trim()}.txt`
      await writeFile(path.join(home, name), 'The lighthouse stays lit.')
      await app.evaluate(({ dialog }, files) => {
        dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: files })) as typeof dialog.showOpenDialog
      }, [path.join(home, name)])
      await page.getByRole('button', { name: 'Import document' }).first().click()
      await page.locator('.binder-attachments__item').first().click()
      const pane = page.getByTestId('reference-pane')
      await expect(pane.getByText('The lighthouse stays lit.')).toBeVisible()
      await expect(binder).toHaveClass(/--collapsed/)
      await expect(pane).toBeFocused()
      await pane.getByRole('button', { name: 'Close reference document' }).click()
      await expect(pane).toHaveCount(0)
    } finally {
      await app.close()
      await rm(home, { recursive: true, force: true })
    }
  })

  test('every view keeps its parts apart in the column a source leaves', async () => {
    const { app, page, home, fixtures } = await launch()
    try {
      await page.setViewportSize({ width: 1400, height: 900 })
      await page.getByLabel('Project title').fill('Reference Columns')
      await page.getByRole('radio', { name: /^Custom Blank/ }).click()
      await page.getByRole('button', { name: 'Start writing' }).click()
      await page.getByRole('button', { name: 'Show structure' }).click()
      await page.getByRole('button', { name: 'Show context' }).click()
      await app.evaluate(({ dialog }, files) => {
        dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: files })) as typeof dialog.showOpenDialog
      }, [fixtures.find((file) => file.endsWith('list.csv'))!])
      await page.getByRole('button', { name: 'Import document' }).first().click()
      await openAttachment(page, 'list.csv')

      // The writing tools, in the same narrow column.
      const tools = page.locator('#editor-markdown-tools')
      if (!(await tools.isVisible())) await page.locator('[aria-controls="editor-markdown-tools"]').click()
      await expect(tools).toBeVisible()
      const covered = await tools.locator('button, select').evaluateAll((controls) =>
        controls.filter((control) => {
          control.scrollIntoView({ block: 'nearest' })
          const { left, top, width, height } = control.getBoundingClientRect()
          return !control.contains(document.elementFromPoint(left + width / 2, top + height / 2))
        }).map((control) => control.getAttribute('aria-label'))
      )
      expect(covered).toEqual([])

      const view = page.locator('.workspace-alt-view')
      for (const name of ['Research', 'Timeline', 'Outliner', 'Corkboard', 'Scrivenings']) {
        await page.getByRole('tab', { name, exact: true }).click()
        await expect(view.getByRole('heading', { level: 2 }).first()).toBeVisible()
        const problems = await view.evaluate((element) => {
          const found = element.scrollWidth > element.clientWidth + 1 ? ['scrolls sideways'] : []
          for (const group of element.querySelectorAll('.workspace-alt-view__header, .research-view__layout, .timeline-view-shell')) {
            const boxes = [...group.children].map((child) => child.getBoundingClientRect())
            boxes.forEach((a, i) =>
              boxes.slice(i + 1).forEach((b) => {
                if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) found.push(`${group.className} overlaps`)
              })
            )
          }
          return found
        })
        expect(problems, name).toEqual([])
      }
    } finally {
      await app.close()
      await rm(home, { recursive: true, force: true })
    }
  })
})
