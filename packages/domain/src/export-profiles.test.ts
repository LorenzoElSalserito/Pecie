import { describe, expect, it } from 'vitest'

import { defaultExportProfileName, defaultExportProfilesByTemplate } from './export-profiles'
import type { ProjectTemplateId } from './project-templates'

describe('default export profile names', () => {
  it('recognises every default profile by its template and format', () => {
    for (const [template, profiles] of Object.entries(defaultExportProfilesByTemplate)) {
      for (const profile of profiles) {
        const name = defaultExportProfileName(profile)
        expect(name?.template, profile.id).toBe(template as ProjectTemplateId)
        expect(name?.variant === 'markdown-pdf' ? 'pdf' : name?.variant, profile.id).toBe(profile.format)
      }
    }
  })

  it('leaves renamed profiles and those of others alone', () => {
    expect(defaultExportProfileName({ id: 'thesis-pdf', label: 'For the printer' })).toBeUndefined()
    expect(defaultExportProfileName({ id: 'my-pdf', label: 'Tesi - PDF' })).toBeUndefined()
  })
})
