import { defaultExportProfilesByTemplate, projectTemplates } from '@pecie/domain'
import { DOCUMENT_KINDS, EXPORT_FORMATS } from '@pecie/pack-contract'
import { describe, expect, it } from 'vitest'

describe('lists of the pack contract', () => {
  it('name every kind of document and every export format of Pecie', () => {
    expect([...DOCUMENT_KINDS].sort()).toEqual(
      Object.keys(projectTemplates)
        .filter((id) => id !== 'blank')
        .sort()
    )
    const formats = new Set(defaultExportProfilesByTemplate.blank.map((profile) => profile.format))
    expect([...EXPORT_FORMATS].sort()).toEqual([...formats].sort())
  })
})
