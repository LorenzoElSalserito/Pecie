/**
 * Errors a person can act on. The main process throws them with a code and the values the message
 * needs; the interface turns the code into a sentence in the reader's language. The text after the
 * marker is a technical detail for the logs.
 */
export const USER_ERROR_CODES = [
  'project-exists',
  'project-structure-unavailable',
  'policy-publishers',
  'project-extension-required',
  'project-busy',
  'node-folder-only',
  'transfer-notes-only',
  'document-not-found',
  'node-not-found',
  'root-immovable',
  'root-undeletable',
  'move-into-descendant',
  'milestone-no-changes',
  'export-no-documents',
  'export-failed',
  'export-template-error',
  'export-outside-folder',
  'export-profile-invalid',
  'citation-profile-invalid',
  'export-component-missing',
  'privacy-needs-project',
  'image-format',
  'image-not-file',
  'image-too-large',
  'saved-search-invalid',
  'tag-invalid',
  'tag-exists',
  'reset-confirmation-mismatch',
  'plugin-not-found',
  'research-item-not-found'
] as const

export type UserErrorCode = (typeof USER_ERROR_CODES)[number]
export type UserErrorParams = Record<string, string>

const OPEN = '‹pecie-error›'
const CLOSE = '‹/pecie-error›'

export class UserFacingError extends Error {
  constructor(
    readonly code: UserErrorCode,
    readonly params: UserErrorParams = {},
    detail?: string
  ) {
    super(`${OPEN}${JSON.stringify({ code, params })}${CLOSE}${detail ? ` ${detail}` : ''}`)
    this.name = 'UserFacingError'
  }
}

/** The code and values carried by a message, wherever it sits in it (IPC adds its own prefix). */
export function readUserError(message: string): { code: UserErrorCode; params: UserErrorParams } | null {
  const start = message.indexOf(OPEN)
  const end = message.indexOf(CLOSE, start)
  if (start === -1 || end === -1) return null
  try {
    const value = JSON.parse(message.slice(start + OPEN.length, end)) as { code?: unknown; params?: unknown }
    if (!USER_ERROR_CODES.includes(value.code as UserErrorCode)) return null
    const params =
      value.params && typeof value.params === 'object'
        ? Object.fromEntries(Object.entries(value.params).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
        : {}
    return { code: value.code as UserErrorCode, params }
  } catch {
    return null
  }
}
