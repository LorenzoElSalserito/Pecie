import { describe, expect, it } from 'vitest'

import { decideExternalChange } from './external-document-change'

describe('decideExternalChange', () => {
  it('reloads a document with nothing unsaved', () => {
    expect(decideExternalChange({ saving: false, hasUnsavedChanges: false })).toBe('reload')
  })

  it('waits for an in-flight save before reloading', () => {
    expect(decideExternalChange({ saving: true, hasUnsavedChanges: false })).toBe('after-save')
    expect(decideExternalChange({ saving: true, hasUnsavedChanges: true })).toBe('after-save')
  })

  it('keeps unsaved edits', () => {
    expect(decideExternalChange({ saving: false, hasUnsavedChanges: true })).toBe('keep-local')
  })
})
