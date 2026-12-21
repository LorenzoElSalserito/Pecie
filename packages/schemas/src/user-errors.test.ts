import { describe, expect, it } from 'vitest'

import { UserFacingError, readUserError } from './user-errors'

describe('user-facing errors', () => {
  it('carries the code and values through the prefix IPC adds', () => {
    const error = new UserFacingError('tag-exists', { name: 'v1.0' }, 'refs/tags/v1.0')
    const wrapped = `Error invoking remote method 'expert:createTag': Error: ${error.message}`
    expect(readUserError(wrapped)).toEqual({ code: 'tag-exists', params: { name: 'v1.0' } })
  })

  it('ignores messages without a code, or with one it does not know', () => {
    expect(readUserError('Something broke')).toBeNull()
    expect(readUserError('‹pecie-error›{"code":"nope","params":{}}‹/pecie-error›')).toBeNull()
    expect(readUserError('‹pecie-error›{broken‹/pecie-error›')).toBeNull()
  })
})
