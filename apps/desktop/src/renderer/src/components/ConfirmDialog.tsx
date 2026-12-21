import { Button, Dialog } from '@pecie/ui'
import type { SupportedLocale } from '@pecie/schemas'

import { t } from '../i18n'

/**
 * Asks before an action that cannot be undone. Focus starts on Cancel, so pressing Enter by habit
 * never confirms a deletion; Escape and the scrim also cancel.
 */
export function ConfirmDialog({
  locale,
  open,
  title,
  body,
  confirmLabel,
  busy = false,
  onConfirm,
  onCancel
}: {
  locale: SupportedLocale
  open: boolean
  title: string
  body: string
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}): React.JSX.Element | null {
  return (
    <Dialog icon="trash3" onClose={busy ? undefined : onCancel} open={open} role="alertdialog" size="compact" title={title}>
      <div className="dialog-form">
        <p>{body}</p>
        <div className="dialog-actions">
          {/* eslint-disable-next-line jsx-a11y/no-autofocus -- the safe choice takes focus in a destructive confirmation */}
          <Button autoFocus data-autofocus disabled={busy} onClick={onCancel} type="button" variant="ghost">
            {t(locale, 'cancel')}
          </Button>
          <Button disabled={busy} onClick={onConfirm} type="button" variant="danger">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
