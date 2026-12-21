import type { PluginPackCandidate, SupportedLocale } from '@pecie/schemas'
import { Banner, Button, Dialog } from '@pecie/ui'

import { t } from '../../i18n'

/** Shown before a plugin is installed: who made it, what it can change, when it runs and what it is given. */
export function PluginConsentDialog({
  locale,
  candidate,
  busy,
  onCancel,
  onInstall
}: {
  locale: SupportedLocale
  candidate: PluginPackCandidate | null
  busy: boolean
  onCancel: () => void
  onInstall: (candidate: PluginPackCandidate) => void
}): React.JSX.Element | null {
  if (!candidate) return null
  const { plugin, publisher, signature, installedVersion } = candidate
  return (
    <Dialog
      icon="puzzle"
      onClose={busy ? undefined : onCancel}
      open
      role="alertdialog"
      size="compact"
      title={t(locale, 'pluginPackConfirmTitle', { title: plugin.label })}
    >
      <div className="dialog-form plugin-consent">
        <div>
          <p>
            {t(locale, 'templatePacksPublisher', { publisher })} · {t(locale, 'templatePacksVersion', { version: plugin.version })}
          </p>
          <p className="template-packs__signature" data-signature={signature}>
            {t(locale, `templatePackSignature_${signature}`)}
          </p>
        </div>
        {plugin.description ? <p>{plugin.description}</p> : null}
        <div>
          <h4>{t(locale, 'pluginPackCan')}</h4>
          <p>{t(locale, plugin.permissions.includes('project.write') ? 'pluginPackCanWrite' : 'pluginPackCannotWrite')}</p>
        </div>
        <div>
          <h4>{t(locale, 'pluginPackWhen')}</h4>
          <ul>
            {plugin.hooks.map((hook) => (
              <li key={hook}>{t(locale, `pluginPackHook_${hook}`)}</li>
            ))}
          </ul>
        </div>
        <p>{t(locale, 'pluginPackLimits')}</p>
        {installedVersion ? <p>{t(locale, 'pluginPackReplaces', { version: installedVersion })}</p> : null}
        {signature === 'verified' ? null : <Banner>{t(locale, 'pluginPackUntrusted')}</Banner>}
        <div className="dialog-actions">
          {/* eslint-disable-next-line jsx-a11y/no-autofocus -- installing code must be a deliberate choice */}
          <Button autoFocus data-autofocus disabled={busy} onClick={onCancel} type="button" variant="ghost">
            {t(locale, 'cancel')}
          </Button>
          <Button disabled={busy} onClick={() => onInstall(candidate)} type="button">
            {t(locale, 'pluginPackConfirm')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
