import { PACK_ISSUE_CODES } from '@pecie/pack-contract'
import { describe, expect, it } from 'vitest'

import { dictionaries } from '../../i18n'
import { templatePackIssueMessages } from './template-pack-issues'

describe('template pack problems', () => {
  it('gives every problem a sentence in every language', () => {
    for (const code of [...PACK_ISSUE_CODES, 'incompatible']) {
      const [key] = templatePackIssueMessages([{ code, path: '' }])
      for (const dictionary of Object.values(dictionaries))
        expect(dictionary[key], code).toBeTruthy()
    }
  })

  it('says each kind of problem once, and treats an unknown code as an inconsistent pack', () => {
    expect(
      templatePackIssueMessages([
        { code: 'hash-mismatch', path: 'a.css' },
        { code: 'missing-file', path: 'b.css' },
        { code: 'undeclared-file', path: 'c.txt' },
        { code: 'something-new', path: '' }
      ])
    ).toEqual([
      'templatePackProblemDamaged',
      'templatePackProblemUnsafe',
      'templatePackProblemInvalid'
    ])
  })
})
