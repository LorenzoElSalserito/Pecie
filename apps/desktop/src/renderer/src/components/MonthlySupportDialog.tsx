import { useEffect, useRef, useState } from 'react'

import { DONATION_TIERS, SUGGESTED_DONATION, type DonationChoice, type SupportedLocale } from '@pecie/schemas'
import { Button, Dialog, Icon, IconButton } from '@pecie/ui'

import mark from '../asset/Icon.svg'
import { t } from '../i18n'

export function MonthlySupportDialog({ locale, onClose }: {
  locale: SupportedLocale
  onClose: () => void
}): React.JSX.Element {
  const [choice, setChoice] = useState<DonationChoice>(SUGGESTED_DONATION)
  const [opened, setOpened] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const messageRef = useRef<HTMLParagraphElement>(null)
  const thanksRef = useRef<HTMLHeadingElement>(null)
  const amountGroup = 'monthly-support-amount'
  const euros = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

  useEffect(() => { messageRef.current?.focus() }, [])
  useEffect(() => { if (opened) thanksRef.current?.focus() }, [opened])

  const donate = async () => {
    if (pending) return
    setPending(true)
    setFailed(false)
    try {
      const response = await window.pecie.invokeSafe('support:openDonation', { amount: choice })
      if (response.opened) setOpened(true)
      else setFailed(true)
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open onClose={onClose} className="support-appeal" title={t(locale, 'appealTitle')}>
      <IconButton aria-label={t(locale, 'close')} className="support-appeal__close" onClick={onClose}>
        <Icon name="x-lg" />
      </IconButton>
      <div className="support-appeal__layout">
        <aside className="support-appeal__visual" aria-hidden="true">
          <div className="support-appeal__emblem">
            <img src={mark} alt="" width="88" height="88" />
            <span className="support-appeal__heart"><Icon name="heart-fill" size="lg" /></span>
          </div>
          <p className="support-appeal__tagline">{t(locale, 'appealTagline')}</p>
          <span className="support-appeal__rule" />
          <p>{t(locale, 'appealVisualNote')}</p>
        </aside>
        <div className="support-appeal__body">
          {opened ? (
            <div className="support-appeal__thanks">
              <h3 ref={thanksRef} tabIndex={-1}>{t(locale, 'appealThanksTitle')}</h3>
              <p>{t(locale, 'appealThanksBody')}</p>
              <p>{t(locale, 'appealPaymentPrivacy')}</p>
              <Button onClick={onClose}>{t(locale, 'close')}</Button>
            </div>
          ) : (
            <>
              <p className="support-appeal__eyebrow">{t(locale, 'appealEyebrow')}</p>
              <p ref={messageRef} tabIndex={-1} className="support-appeal__lead">{t(locale, 'appealLead')}</p>
              <p>{t(locale, 'appealBody')}</p>
              <p className="support-appeal__signature">{t(locale, 'appealSignature')}</p>
              <fieldset className="support-appeal__tiers">
                <legend>{t(locale, 'appealTiers')}</legend>
                <div className="support-appeal__amounts">
                  {[...DONATION_TIERS, 'other' as const].map((amount) => (
                    <label className="support-appeal__tier" key={amount} data-selected={choice === amount || undefined}>
                      <input type="radio" name={amountGroup} checked={choice === amount} onChange={() => setChoice(amount)} />
                      <span className="support-appeal__sum">{amount === 'other' ? t(locale, 'appealOther') : euros.format(amount)}</span>
                      {amount === SUGGESTED_DONATION ? <span className="support-appeal__badge">{t(locale, 'appealSuggested')}</span> : null}
                    </label>
                  ))}
                </div>
                <p className="support-appeal__impact" aria-live="polite">{t(locale, `appealImpact_${choice}`)}</p>
              </fieldset>
              <div className="support-appeal__actions">
                <Button disabled={pending} onClick={() => void donate()}>
                  <Icon name="heart-fill" />
                  {choice === 'other' ? t(locale, 'appealDonateOther') : t(locale, 'appealDonate', { amount: euros.format(choice) })}
                  <Icon name="box-arrow-up" />
                </Button>
                <Button onClick={onClose} variant="ghost">{t(locale, 'appealLater')}</Button>
              </div>
              {failed ? <p role="alert">{t(locale, 'appealFailed')}</p> : null}
              <p className="support-appeal__note">{t(locale, 'appealNote')}</p>
            </>
          )}
        </div>
      </div>
    </Dialog>
  )
}
