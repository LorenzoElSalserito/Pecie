import { useCallback, useEffect, useState } from 'react'

import type { ListInstalledPluginsResponse, PluginListItem, PluginPackCandidate, SupportedLocale } from '@pecie/schemas'
import { Banner, Button } from '@pecie/ui'

import { useOrganizationPolicy } from '../../hooks/useOrganizationPolicy'
import { t } from '../../i18n'
import { ConfirmDialog } from '../ConfirmDialog'
import { PackOutcome, type Outcome } from './PackOutcome'
import { PluginConsentDialog } from './PluginConsentDialog'
import { PolicyNotice } from './PolicyNotice'

export function PluginsSection({ id, locale, showTechnicalDetails }: { id: string; locale: SupportedLocale; showTechnicalDetails: boolean }): React.JSX.Element {
  const policy = useOrganizationPolicy()
  const [pluginInventory, setPluginInventory] = useState<ListInstalledPluginsResponse | null>(null)
  const [pluginLoading, setPluginLoading] = useState(false)
  const [pluginError, setPluginError] = useState<string | null>(null)
  const [pluginBusyId, setPluginBusyId] = useState<string | null>(null)
  const [packBusy, setPackBusy] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [candidate, setCandidate] = useState<PluginPackCandidate | null>(null)
  const [pendingRemoval, setPendingRemoval] = useState<PluginListItem | null>(null)

  const load = useCallback(async () => {
    setPluginLoading(true)
    try {
      const response = await window.pecie.invokeSafe('plugins:listInstalled', {})
      setPluginInventory(response)
      setPluginError(null)
    } catch {
      setPluginInventory(null)
      setPluginError(t(locale, 'pluginManagerLoadFailed'))
    } finally {
      setPluginLoading(false)
    }
  }, [locale])

  useEffect(() => {
    void load()
  }, [load])

  async function runPackAction(action: () => Promise<Outcome | null>): Promise<void> {
    setPackBusy(true)
    setOutcome(null)
    try {
      setOutcome(await action())
    } catch {
      setOutcome({ tone: 'error', text: t(locale, 'pluginPackActionFailed'), issues: [] })
    } finally {
      setPackBusy(false)
      setPendingRemoval(null)
    }
  }

  const refused = (response: { status: string; issues: Outcome['issues'] }): Outcome =>
    response.status === 'incompatible'
      ? {
          tone: 'error',
          text: t(locale, 'templatePacksIncompatibleResult', { range: response.issues[0]?.detail ?? '' }),
          issues: []
        }
      : { tone: 'error', text: t(locale, 'templatePacksRejected'), issues: response.issues }

  async function chooseFile(): Promise<void> {
    let found: PluginPackCandidate | undefined
    await runPackAction(async () => {
      const response = await window.pecie.invokeSafe('pluginPacks:inspect', {})
      found = response.candidate
      return response.status === 'ready' || response.status === 'canceled' ? null : refused(response)
    })
    // Only once nothing is busy: the dialog gives the focus to Cancel, which must be enabled to take it.
    if (found) setCandidate(found)
  }

  const install = (chosen: PluginPackCandidate): Promise<void> =>
    runPackAction(async () => {
      try {
        const response = await window.pecie.invokeSafe('pluginPacks:install', {
          path: chosen.path,
          archiveHash: chosen.archiveHash
        })
        if (response.status === 'rejected' || response.status === 'incompatible') return refused(response)
        await load()
        const key = { installed: 'templatePacksInstalled', updated: 'templatePacksUpdated', unchanged: 'templatePacksUnchanged' }[response.status]
        return { tone: 'success', text: t(locale, key, { title: chosen.plugin.label, version: chosen.plugin.version }), issues: [] }
      } finally {
        setCandidate(null)
      }
    })

  const restorePrevious = ({ manifest, pack }: PluginListItem): Promise<void> =>
    runPackAction(async () => {
      setPluginInventory(await window.pecie.invokeSafe('pluginPacks:restorePrevious', { pluginId: manifest.id }))
      return {
        tone: 'success',
        text: t(locale, 'templatePacksRestored', { title: manifest.label, version: pack?.previousVersion ?? '' }),
        issues: []
      }
    })

  const remove = ({ manifest }: PluginListItem): Promise<void> =>
    runPackAction(async () => {
      setPluginInventory(await window.pecie.invokeSafe('pluginPacks:remove', { pluginId: manifest.id }))
      return { tone: 'success', text: t(locale, 'templatePacksRemoved', { title: manifest.label }), issues: [] }
    })

  const installedPlugins = pluginInventory?.plugins ?? []
  const pluginDiagnostics = pluginInventory?.diagnostics ?? []
  const enabledPluginCount = installedPlugins.filter((plugin) => plugin.enabled && !plugin.pack?.blocked && !plugin.blockedByPolicy).length

  return (
    <section className="context-card template-packs" id={id}>
      <div className="context-card__heading">
        <div>
          <h3 tabIndex={-1}>{t(locale, 'pluginManagerTitle')}</h3>
          <p>{t(locale, 'pluginManagerBody')}</p>
        </div>
        <div className="template-packs__buttons">
          <Button disabled={pluginLoading} onClick={() => void load()} size="sm" type="button" variant="ghost">
            {t(locale, 'pluginManagerRefresh')}
          </Button>
          {policy?.plugins === 'none' ? null : (
            <Button disabled={packBusy} onClick={() => void chooseFile()} size="sm" type="button" variant="secondary">
              {t(locale, 'pluginPackInstall')}
            </Button>
          )}
        </div>
      </div>
      <PolicyNotice about="plugins" locale={locale} policy={policy} />
      {outcome ? (
        <PackOutcome locale={locale} notAPack="pluginPackProblemNotAPlugin" outcome={outcome} showTechnicalDetails={showTechnicalDetails} />
      ) : null}
      <Banner>{t(locale, showTechnicalDetails ? 'pluginManagerDisclosure' : 'pluginManagerStandardDisclosure')}</Banner>
      {pluginInventory ? (
        <dl className="meta-list">
          <div>
            <dt>{t(locale, 'pluginManagerInstalledCount')}</dt>
            <dd>{installedPlugins.length}</dd>
          </div>
          <div>
            <dt>{t(locale, 'pluginManagerEnabledCount')}</dt>
            <dd>{enabledPluginCount}</dd>
          </div>
          {showTechnicalDetails ? (
            <div>
              <dt>{t(locale, 'pluginManagerDiagnosticCount')}</dt>
              <dd>{pluginDiagnostics.length}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      {pluginLoading ? <Banner>{t(locale, 'pluginManagerLoading')}</Banner> : null}
      {pluginError ? <Banner role="alert">{pluginError}</Banner> : null}
      {!pluginLoading && installedPlugins.length === 0 && pluginDiagnostics.length === 0 ? <p>{t(locale, 'pluginManagerEmpty')}</p> : null}
      <div className="privacy-inventory">
        {installedPlugins.map((plugin) => (
          <article className="privacy-item-card" data-plugin-id={plugin.manifest.id} key={plugin.manifest.id}>
            <div className="privacy-item-card__header">
              <div>
                <h4>{plugin.manifest.label}</h4>
                {plugin.pack?.publisher ? <p>{t(locale, 'templatePacksPublisher', { publisher: plugin.pack.publisher })}</p> : null}
                {plugin.pack ? (
                  <p className="template-packs__signature" data-signature={plugin.pack.signature}>
                    {t(locale, plugin.pack.blocked ? `pluginPackBlocked_${plugin.pack.blocked}` : `templatePackSignature_${plugin.pack.signature}`)}
                  </p>
                ) : null}
              </div>
              {plugin.blockedByPolicy ? <strong>{t(locale, 'policyBlocked')}</strong> : null}
              {plugin.pack?.blocked || plugin.blockedByPolicy ? null : (
                <div className="template-packs__buttons">
                  <strong>{t(locale, plugin.enabled ? 'pluginManagerEnabled' : 'pluginManagerDisabled')}</strong>
                  <Button
                    disabled={pluginBusyId === plugin.manifest.id}
                    onClick={async () => {
                      const nextEnabled = !plugin.enabled
                      setPluginBusyId(plugin.manifest.id)
                      try {
                        const response = await window.pecie.invokeSafe('plugins:setEnabled', { pluginId: plugin.manifest.id, enabled: nextEnabled })
                        setPluginInventory((current) => {
                          if (!current) {
                            return { plugins: [response.plugin], diagnostics: response.diagnostics }
                          }
                          return {
                            plugins: current.plugins.map((entry) => (entry.manifest.id === response.plugin.manifest.id ? response.plugin : entry)),
                            diagnostics: response.diagnostics
                          }
                        })
                        setPluginError(null)
                      } catch {
                        setPluginError(t(locale, 'pluginManagerUpdateFailed'))
                      } finally {
                        setPluginBusyId(null)
                      }
                    }}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {t(locale, plugin.enabled ? 'pluginManagerDisable' : 'pluginManagerEnable')}
                  </Button>
                </div>
              )}
            </div>
            <div className="privacy-item-card__meta">
              <span>{t(locale, 'templatePacksVersion', { version: plugin.manifest.version })}</span>
              {showTechnicalDetails ? (
                <>
                  <span>
                    {plugin.manifest.permissions.length} {t(locale, 'pluginManagerPermissions')}
                  </span>
                  <span>
                    {plugin.manifest.hooks.length} {t(locale, 'pluginManagerHooks')}
                  </span>
                </>
              ) : null}
            </div>
            {plugin.manifest.description ? <p>{plugin.manifest.description}</p> : null}
            {showTechnicalDetails ? (
              <dl className="meta-list">
                <div>
                  <dt>{t(locale, 'pluginManagerPluginId')}</dt>
                  <dd className="meta-list__mono">{plugin.manifest.id}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'pluginManagerEntryPoint')}</dt>
                  <dd className="meta-list__mono">{plugin.manifest.entryPoint}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'pluginManagerSourcePath')}</dt>
                  <dd className="meta-list__mono">{plugin.sourcePath}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'pluginManagerPermissions')}</dt>
                  <dd className="meta-list__mono">{plugin.manifest.permissions.join(', ')}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'pluginManagerHooks')}</dt>
                  <dd className="meta-list__mono">{plugin.manifest.hooks.join(', ')}</dd>
                </div>
              </dl>
            ) : null}
            {plugin.pack ? (
              <div className="template-packs__actions">
                {plugin.pack.previousVersion ? (
                  <Button disabled={packBusy} onClick={() => void restorePrevious(plugin)} size="sm" type="button" variant="secondary">
                    {t(locale, 'templatePacksRestorePrevious', { version: plugin.pack.previousVersion })}
                  </Button>
                ) : null}
                <Button disabled={packBusy} onClick={() => setPendingRemoval(plugin)} size="sm" type="button" variant="secondary">
                  {t(locale, 'templatePacksRemove')}
                </Button>
              </div>
            ) : null}
          </article>
        ))}
        {showTechnicalDetails
          ? pluginDiagnostics.map((diagnostic) => (
              <article className="privacy-item-card" key={diagnostic.sourcePath}>
                <div className="privacy-item-card__header">
                  <div>
                    <h4>{t(locale, 'pluginManagerDiagnosticTitle')}</h4>
                    <p className="meta-list__mono">{diagnostic.sourcePath}</p>
                  </div>
                  <strong>{diagnostic.severity}</strong>
                </div>
                <p>{diagnostic.message}</p>
              </article>
            ))
          : null}
      </div>

      <PluginConsentDialog
        busy={packBusy}
        candidate={candidate}
        locale={locale}
        onCancel={() => setCandidate(null)}
        onInstall={(chosen) => void install(chosen)}
      />
      <ConfirmDialog
        body={pendingRemoval ? t(locale, 'templatePacksRemoveConfirm', { title: pendingRemoval.manifest.label }) : ''}
        busy={packBusy}
        confirmLabel={t(locale, 'templatePacksRemove')}
        locale={locale}
        onCancel={() => setPendingRemoval(null)}
        onConfirm={() => {
          if (pendingRemoval) void remove(pendingRemoval)
        }}
        open={pendingRemoval !== null}
        title={t(locale, 'pluginPackRemoveTitle')}
      />
    </section>
  )
}
