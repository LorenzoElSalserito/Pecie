import { useEffect, useState } from 'react'

import type { PublisherKeySummary, ReadPublisherKeyResponse, SupportedLocale } from '@pecie/schemas'
import { Button, Dialog } from '@pecie/ui'

import { t } from '../../i18n'
import { ConfirmDialog } from '../ConfirmDialog'

type KeyCandidate = NonNullable<ReadPublisherKeyResponse['key']>

/** The publishers whose signed packs count as verified. A key is trusted only after its code has been shown. */
export function PublisherKeys({
  locale,
  mayAdd,
  onChange
}: {
  locale: SupportedLocale
  /** False when the organisation allows only the publishers it chose. */
  mayAdd: boolean
  /** Called when the trusted keys change, since the packs they verify change with them. */
  onChange: () => void
}): React.JSX.Element {
  const [keys, setKeys] = useState<PublisherKeySummary[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [candidate, setCandidate] = useState<KeyCandidate | null>(null)
  const [pendingRemoval, setPendingRemoval] = useState<PublisherKeySummary | null>(null)

  useEffect(() => {
    let ignore = false
    window.pecie
      .invokeSafe('publisherKeys:list', {})
      .then((response) => {
        if (!ignore) setKeys(response.keys)
      })
      .catch(() => {
        if (!ignore) setMessage({ tone: 'error', text: t(locale, 'publisherKeysFailed') })
      })
    return () => {
      ignore = true
    }
  }, [locale])

  async function run(action: () => Promise<void>): Promise<void> {
    setBusy(true)
    setMessage(null)
    try {
      await action()
    } catch {
      setMessage({ tone: 'error', text: t(locale, 'publisherKeysFailed') })
    } finally {
      setBusy(false)
      setCandidate(null)
      setPendingRemoval(null)
    }
  }

  async function chooseKeyFile(): Promise<void> {
    setMessage(null)
    try {
      const response = await window.pecie.invokeSafe('publisherKeys:read', {})
      if (response.status === 'invalid') setMessage({ tone: 'error', text: t(locale, 'publisherKeysInvalid') })
      if (response.key) setCandidate(response.key)
    } catch {
      setMessage({ tone: 'error', text: t(locale, 'publisherKeysFailed') })
    }
  }

  const trust = (key: KeyCandidate): Promise<void> =>
    run(async () => {
      const response = await window.pecie.invokeSafe('publisherKeys:add', {
        name: key.name,
        publicKey: key.publicKey
      })
      setKeys(response.keys)
      setMessage({ tone: 'success', text: t(locale, 'publisherKeysAdded', { name: key.name }) })
      onChange()
    })

  const remove = (key: PublisherKeySummary): Promise<void> =>
    run(async () => {
      const response = await window.pecie.invokeSafe('publisherKeys:remove', { keyId: key.keyId })
      setKeys(response.keys)
      setMessage({ tone: 'success', text: t(locale, 'publisherKeysRemoved', { name: key.name }) })
      onChange()
    })

  return (
    <div className="publisher-keys">
      <div className="context-card__heading">
        <div>
          <h4>{t(locale, 'publisherKeysTitle')}</h4>
          <p>{t(locale, 'publisherKeysBody')}</p>
        </div>
        {mayAdd ? (
          <Button disabled={busy} onClick={() => void chooseKeyFile()} size="sm" type="button" variant="secondary">
            {t(locale, 'publisherKeysAdd')}
          </Button>
        ) : null}
      </div>

      {message ? (
        <div
          className={`message-box${message.tone === 'error' ? ' message-box--error' : ''}`}
          role={message.tone === 'error' ? 'alert' : 'status'}
        >
          <p>{message.text}</p>
        </div>
      ) : null}

      {keys && keys.length === 0 ? <p>{t(locale, 'publisherKeysEmpty')}</p> : null}
      {keys && keys.length > 0 ? (
        <ul className="publisher-keys__list">
          {keys.map((key) => (
            <li key={key.keyId}>
              <div>
                <strong>{key.name}</strong>
                <span className="publisher-keys__code">
                  {t(locale, 'publisherKeysFingerprint', { fingerprint: key.fingerprint })}
                </span>
                {key.managed ? <span className="publisher-keys__code">{t(locale, 'policyKeyManaged')}</span> : null}
                {key.ignored ? <span className="publisher-keys__code">{t(locale, 'policyKeyIgnored')}</span> : null}
              </div>
              {key.managed ? null : (
                <Button
                  aria-label={t(locale, 'publisherKeysRemoveLabel', { name: key.name })}
                  disabled={busy}
                  onClick={() => setPendingRemoval(key)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  {t(locale, 'templatePacksRemove')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      <Dialog
        icon="shield-lock"
        onClose={busy ? undefined : () => setCandidate(null)}
        open={candidate !== null}
        role="alertdialog"
        size="compact"
        title={t(locale, 'publisherKeysConfirmTitle')}
      >
        {candidate ? (
          <div className="dialog-form">
            <p>{t(locale, 'publisherKeysConfirmBody', { name: candidate.name })}</p>
            <p className="publisher-keys__code publisher-keys__code--compare">
              {t(locale, 'publisherKeysFingerprint', { fingerprint: candidate.fingerprint })}
            </p>
            <div className="dialog-actions">
              {/* eslint-disable-next-line jsx-a11y/no-autofocus -- trusting a key must be a deliberate choice */}
              <Button autoFocus data-autofocus disabled={busy} onClick={() => setCandidate(null)} type="button" variant="ghost">
                {t(locale, 'cancel')}
              </Button>
              <Button disabled={busy} onClick={() => void trust(candidate)} type="button">
                {t(locale, 'publisherKeysTrust')}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <ConfirmDialog
        body={pendingRemoval ? t(locale, 'publisherKeysRemoveConfirm', { name: pendingRemoval.name }) : ''}
        busy={busy}
        confirmLabel={t(locale, 'templatePacksRemove')}
        locale={locale}
        onCancel={() => setPendingRemoval(null)}
        onConfirm={() => {
          if (pendingRemoval) void remove(pendingRemoval)
        }}
        open={pendingRemoval !== null}
        title={t(locale, 'publisherKeysRemoveTitle')}
      />
    </div>
  )
}
