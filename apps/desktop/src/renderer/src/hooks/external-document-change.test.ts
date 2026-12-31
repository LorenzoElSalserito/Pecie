import { describe, expect, it } from 'vitest'

import { caretAfterChange, decideExternalChange, externalChangeOutcome, isSamePage, withChange, type ExternalChange } from './external-document-change'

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

describe('isSamePage', () => {
  it('knows the page again whatever is around its text', () => {
    const shown = { title: 'Dawn', body: 'The first boat leaves.' }
    expect(isSamePage({ title: 'Dawn', body: 'The first boat leaves.\n' }, shown)).toBe(true)
    expect(isSamePage({ title: 'Dawn', body: 'The first boat leaves.\n' }, { ...shown, body: 'The first boat leaves.\n\n\n' })).toBe(true)
    expect(isSamePage({ title: 'Dawn', body: 'The first boat leaves.\n' }, { ...shown, body: '\n  The first boat leaves.' })).toBe(true)
    expect(isSamePage({ title: 'Dawn', body: 'The first boat leaves. Late.\n' }, shown)).toBe(false)
    expect(isSamePage({ title: 'Dusk', body: 'The first boat leaves.\n' }, shown)).toBe(false)
  })
})

const event = (textChanged: boolean, documentId = 'one', source: 'assistant' | 'plugin' = 'assistant') => ({
  projectPath: '/novel.pe',
  documentId,
  source,
  textChanged
})
const outcome = (change: ExternalChange, newText: boolean, unsavedText = false) => externalChangeOutcome(change, { newText, unsavedText })

describe('externalChangeOutcome', () => {
  it('says which text stayed on the page', () => {
    const change = withChange(null, event(true), false)
    expect(outcome(change, true)).toBe('reloaded')
    expect(outcome(change, true, true)).toBe('kept-local')
    expect(outcome(change, false)).toBeNull()
  })

  it('says that a waiting save took the place of the text of an assistant, not of a plugin', () => {
    expect(outcome(withChange(null, event(true), true), false)).toBe('kept-local')
    expect(outcome(withChange(null, event(true, 'one', 'plugin'), true), false)).toBeNull()
  })

  it('says nothing when only the details of the page changed', () => {
    expect(outcome(withChange(null, event(false), true), false)).toBeNull()
    expect(outcome(withChange(null, event(false), false), true, true)).toBeNull()
  })

  it('still tells about the text when the details change right after it', () => {
    const duringSave = withChange(withChange(null, event(true), true), event(false), true)
    expect(outcome(duringSave, false)).toBe('kept-local')
    const afterSave = withChange(withChange(null, event(true), true), event(false), false)
    expect(outcome(afterSave, false)).toBe('kept-local')
  })

  it('leaves out a change to another page', () => {
    expect(withChange(withChange(null, event(true, 'two'), true), event(false), false)).toEqual({
      documentId: 'one',
      source: 'assistant',
      textChanged: false,
      duringSave: false
    })
  })
})

describe('caretAfterChange', () => {
  const page = 'First.\n\nLast.\n'

  it('stays beside the words it was among', () => {
    expect(caretAfterChange(page, 'First.\n\nLast.\n\nNote.\n', 3)).toBe(3)
    expect(caretAfterChange(page, 'Note.\n\nFirst.\n\nLast.\n', 3)).toBe(10)
    expect(caretAfterChange('First', 'First\n\nNote.\n', 5)).toBe(5)
  })

  it('goes to the new end from an empty last line', () => {
    expect(caretAfterChange(page, 'First.\n\nLast.\n\nNote.\n', page.length)).toBe(21)
  })

  it('stays inside a page written anew', () => {
    expect(caretAfterChange(page, 'Other', 10)).toBe(5)
    expect(caretAfterChange('', '', 0)).toBe(0)
  })
})
