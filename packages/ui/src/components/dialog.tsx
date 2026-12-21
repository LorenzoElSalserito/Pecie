import { createElement, useEffect, useRef, type ReactNode } from 'react'
import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from 'react-aria-components'

import type { IconName } from '../icons/registry'
import { Icon } from './icon'

type DialogSize = 'default' | 'compact' | 'wide'

const sizeClasses: Record<DialogSize, string> = {
  default: 'dialog-card',
  compact: 'dialog-card dialog-card--compact',
  wide: 'dialog-card dialog-card--wide'
}

const ModalOverlayRoot = ModalOverlay as unknown as (
  props: Record<string, unknown>
) => React.JSX.Element
const ModalRoot = Modal as unknown as (props: Record<string, unknown>) => React.JSX.Element
const DialogRoot = AriaDialog as unknown as (props: Record<string, unknown>) => React.JSX.Element
const HeadingRoot = Heading as unknown as (props: Record<string, unknown>) => React.JSX.Element

export function Dialog({
  title,
  description,
  icon,
  open,
  onClose,
  size = 'default',
  className,
  role = 'dialog',
  children
}: {
  title?: string
  description?: string
  icon?: IconName
  open: boolean
  onClose?: () => void
  size?: DialogSize
  /** Extra class on the card, for dialogs that own their inner layout (e.g. a fixed nav + scrolling pane). */
  className?: string
  /** `alertdialog` for confirmations that interrupt the flow, such as a permanent deletion. */
  role?: 'dialog' | 'alertdialog'
  children: ReactNode
}): React.JSX.Element | null {
  const dialogRef = useRef<HTMLElement>(null)

  // A focused control that becomes disabled drops the focus to the page, where the overlay no longer
  // hears the keyboard: Escape must still close the dialog on top.
  useEffect(() => {
    if (!open || !onClose) return
    const closeFromPage = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.target !== document.body) return
      const dialogs = document.querySelectorAll('.dialog-card__content')
      if (dialogs[dialogs.length - 1] === dialogRef.current) onClose()
    }
    document.addEventListener('keydown', closeFromPage)
    return () => document.removeEventListener('keydown', closeFromPage)
  }, [open, onClose])

  // Inside another dialog, that one can take the focus back while this one opens: `data-autofocus` marks the
  // control that must have it.
  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      const dialog = dialogRef.current
      if (!dialog || (dialog !== document.activeElement && dialog.contains(document.activeElement))) return
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [open])

  if (!open) {
    return null
  }

  return (
    <ModalOverlayRoot
      className="dialog-scrim"
      isDismissable={Boolean(onClose)}
      isOpen={open}
      shouldCloseOnInteractOutside={(element: Element) => !element.closest('[data-tutorial-coach]')}
      onOpenChange={(nextOpen: boolean) => {
        if (!nextOpen) {
          onClose?.()
        }
      }}
    >
      <ModalRoot className={className ? `${sizeClasses[size]} ${className}` : sizeClasses[size]}>
        <DialogRoot aria-label={title} className="dialog-card__content" ref={dialogRef} role={role}>
          {title ? (
            <div className="dialog-card__header">
              {icon ? (
                <span aria-hidden="true" className="dialog-card__icon">
                  <Icon name={icon} />
                </span>
              ) : null}
              <div className="stack-list">
                {createElement(HeadingRoot, { slot: 'title' }, title)}
                {description ? <p>{description}</p> : null}
              </div>
            </div>
          ) : null}
          {children}
        </DialogRoot>
      </ModalRoot>
    </ModalOverlayRoot>
  )
}
