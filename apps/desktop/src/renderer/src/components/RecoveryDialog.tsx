import { useState } from 'react'

import { Banner, Button, Dialog } from '@pecie/ui'
import type { InspectProjectHealthResponse, SupportedLocale } from '@pecie/schemas'

import { t } from '../i18n'
import { PROJECT_PROBLEM_KEYS } from './utils'

/**
 * Offered when a project cannot be opened normally: lists what is wrong and rebuilds the texts as a
 * new project next to the damaged one, which stays untouched.
 */
export function RecoveryDialog({
  locale,
  projectPath,
  health,
  onRecover,
  onClose
}: {
  locale: SupportedLocale
  projectPath: string | null
  health: InspectProjectHealthResponse | null
  onRecover: () => Promise<void>
  onClose: () => void
}): React.JSX.Element | null {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const open = Boolean(projectPath && health)
  const canRecover = (health?.recoverableFiles ?? 0) > 0

  return (
    <Dialog
      icon="arrow-counterclockwise"
      onClose={busy ? undefined : onClose}
      open={open}
      role="alertdialog"
      size="compact"
      description={projectPath ?? undefined}
      title={t(locale, 'recoveryTitle')}
    >
      <div className="dialog-form">
        <p>{t(locale, 'recoveryProblemsIntro')}</p>
        <ul>
          {(health?.problems ?? []).map((problem) => (
            <li key={problem}>{t(locale, PROJECT_PROBLEM_KEYS[problem])}</li>
          ))}
        </ul>
        <p>
          {canRecover
            ? t(locale, 'recoveryOffer', { count: String(health?.recoverableFiles ?? 0) })
            : t(locale, 'recoveryNothing')}
        </p>
        {error ? <Banner tone="error">{t(locale, 'recoveryFailed')}</Banner> : null}
        <div className="dialog-actions">
          <Button disabled={busy} onClick={onClose} type="button" variant="ghost">
            {canRecover ? t(locale, 'cancel') : t(locale, 'close')}
          </Button>
          {canRecover ? (
            <Button
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                setError(false)
                try {
                  await onRecover()
                } catch {
                  setError(true)
                } finally {
                  setBusy(false)
                }
              }}
              type="button"
            >
              {busy ? t(locale, 'recoveryWorking') : t(locale, 'recoveryAction')}
            </Button>
          ) : null}
        </div>
      </div>
    </Dialog>
  )
}
