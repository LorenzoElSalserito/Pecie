import { writeFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, test } from '@playwright/test'

import { createProject, launchPecie, stubOpenDialog } from './support/pecie-app'

function pdfSaying(text: string): string {
  const content = `BT /F1 12 Tf 20 100 Td (${text}) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ]
  let file = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = file.length
    file += `${index + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const rows = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  return `${file}xref\n0 6\n0000000000 65535 f \n${rows}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${file.length}\n%%EOF\n`
}

test('the search finds the words inside an attached PDF', async () => {
  const session = await launchPecie()
  const { page, home } = session
  try {
    await createProject(session, 'The harbour')
    const source = path.join(home, 'records.pdf')
    await writeFile(source, pdfSaying('Lighthouse keepers of 1887'), 'latin1')
    await stubOpenDialog(session, [source])
    await page.getByRole('button', { name: 'Show structure' }).click()
    await page.getByRole('button', { name: 'Import document' }).first().click()
    await expect(page.locator('.binder-attachments__item', { hasText: 'records.pdf' })).toBeVisible()

    await page.getByRole('button', { name: 'Global search' }).click()
    const search = page.getByRole('dialog', { name: 'Global search' })
    await search.locator('input').first().fill('keepers')
    const files = search.locator('section').filter({ has: page.getByRole('heading', { name: 'Files and attachments' }) })
    await expect(files.locator('.global-search-item', { hasText: 'records.pdf' })).toBeVisible()
  } finally {
    await session.close()
  }
})
