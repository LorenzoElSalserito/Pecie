import { useCallback, useRef } from 'react'

import type { SupportedLocale } from '@pecie/schemas'

import { t } from '../i18n'
import { savePendingText } from './pending-saves'

/** When a second try leaves without the text that could not be saved: not at once, because a double click is not a second try. */
const LEAVE_ANYWAY_MS = { from: 1_000, to: 10_000 }

/**
 * Saves the last words typed before their place leaves the screen; true when it may go. If they cannot be saved it
 * stays and says so; trying again within ten seconds saves once more, and leaves all the same.
 */
export function useLeaving(
  locale: SupportedLocale,
  notify: (message: string, tone: 'error') => void,
  message: 'pendingTextNotSavedOnClose' | 'pendingTextNotSavedOnLeave'
): () => Promise<boolean> {
  const toldAtRef = useRef(-Infinity)
  return useCallback(async () => {
    const askedAt = performance.now()
    if (await savePendingText()) return true
    const sinceTold = askedAt - toldAtRef.current
    if (sinceTold <= LEAVE_ANYWAY_MS.from) return false
    if (sinceTold < LEAVE_ANYWAY_MS.to) return true
    toldAtRef.current = performance.now()
    notify(t(locale, message), 'error')
    return false
  }, [locale, message, notify])
}
