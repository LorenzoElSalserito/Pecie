import { describe, expect, it } from 'vitest'

import { getTemplatePreview } from './utils'

describe('getTemplatePreview', () => {
  it('shows the page that will be created, in the language of the project', () => {
    expect(getTemplatePreview('', 'blank', 'it-IT')).toBe('# Nuovo documento\n')
    expect(getTemplatePreview('Harbour', 'blank', 'en-US')).toBe('# Harbour\n')
    for (const template of ['chapter', 'notes', 'scene'] as const)
      expect(getTemplatePreview('X', template, 'de-DE')).not.toBe(getTemplatePreview('X', template, 'it-IT'))
  })
})
