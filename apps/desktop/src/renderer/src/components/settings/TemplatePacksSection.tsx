import { useCallback, useEffect, useMemo, useState } from 'react'

import type {
  InstallTemplatePackResponse,
  SupportedLocale,
  TemplatePackSummary
} from '@pecie/schemas'
import { Button } from '@pecie/ui'

import { useOrganizationPolicy } from '../../hooks/useOrganizationPolicy'
import { t } from '../../i18n'
import { ConfirmDialog } from '../ConfirmDialog'
import type { TemplateId } from '../types'
import { formatTemplateLabel, INSTALLED_PACKS_EVENT, PROJECT_PACKS_EVENT, structureText } from '../utils'
import { PackOutcome, type Outcome } from './PackOutcome'
import { PolicyNotice } from './PolicyNotice'
import { PublisherKeys } from './PublisherKeys'

function installOutcome(
  locale: SupportedLocale,
  response: InstallTemplatePackResponse
): Outcome | null {
  const pack = response.pack
  switch (response.status) {
    case 'canceled':
      return null
    case 'installed':
    case 'updated':
    case 'unchanged': {
      const key =
        response.status === 'installed'
          ? 'templatePacksInstalled'
          : response.status === 'updated'
            ? 'templatePacksUpdated'
            : 'templatePacksUnchanged'
      return {
        tone: 'success',
        text: t(locale, key, { title: pack?.title ?? '', version: pack?.version ?? '' }),
        issues: []
      }
    }
    case 'incompatible':
      return {
        tone: 'error',
        text: t(locale, 'templatePacksIncompatibleResult', {
          range: response.issues[0]?.detail ?? ''
        }),
        issues: []
      }
    case 'rejected':
      return { tone: 'error', text: t(locale, 'templatePacksRejected'), issues: response.issues }
  }
}

export function TemplatePacksSection({
  id,
  locale,
  currentProjectPath,
  currentProjectKind,
  showTechnicalDetails
}: {
  id: string
  locale: SupportedLocale
  /** The open project, if any: packs can add their export profiles and text styles to it. */
  currentProjectPath?: string | null
  /** What kind of document it is: the packs made for it come first. */
  currentProjectKind?: string
  showTechnicalDetails: boolean
}): React.JSX.Element {
  const policy = useOrganizationPolicy()
  const [packs, setPacks] = useState<TemplatePackSummary[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [pendingRemoval, setPendingRemoval] = useState<TemplatePackSummary | null>(null)

  const fits = useCallback(
    (pack: TemplatePackSummary) => currentProjectKind !== undefined && pack.documentKinds.includes(currentProjectKind),
    [currentProjectKind]
  )
  const orderedPacks = useMemo(() => [...(packs ?? [])].sort((left, right) => Number(fits(right)) - Number(fits(left))), [fits, packs])

  const run = useCallback(
    async (action: () => Promise<Outcome | null>) => {
      setBusy(true)
      try {
        setOutcome(await action())
      } catch {
        setOutcome({ tone: 'error', text: t(locale, 'templatePacksActionFailed'), issues: [] })
      } finally {
        setBusy(false)
      }
    },
    [locale]
  )

  const load = useCallback(
    () =>
      run(async () => {
        setPacks((await window.pecie.invokeSafe('templatePacks:list', {})).packs)
        return null
      }),
    [run]
  )

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (packs) window.dispatchEvent(new Event(INSTALLED_PACKS_EVENT))
  }, [packs])

  const install = (): Promise<void> =>
    run(async () => {
      const response = await window.pecie.invokeSafe('templatePacks:install', {})
      setPacks(response.packs)
      return installOutcome(locale, response)
    })

  const restorePrevious = (pack: TemplatePackSummary): Promise<void> =>
    run(async () => {
      const response = await window.pecie.invokeSafe('templatePacks:restorePrevious', {
        id: pack.id
      })
      setPacks(response.packs)
      const restored = response.packs.find((entry) => entry.id === pack.id)
      return {
        tone: 'success',
        text: t(locale, 'templatePacksRestored', {
          title: pack.title,
          version: restored?.version ?? ''
        }),
        issues: []
      }
    })

  const addToProject = (pack: TemplatePackSummary, projectPath: string): Promise<void> =>
    run(async () => {
      const response = await window.pecie.invokeSafe('templatePacks:addToProject', {
        id: pack.id,
        projectPath
      })
      if (response.status === 'added') window.dispatchEvent(new Event(PROJECT_PACKS_EVENT))
      return response.status === 'rejected'
        ? { tone: 'error', text: t(locale, 'templatePacksAddRejected'), issues: response.issues }
        : {
            tone: 'success',
            text: [
              response.added.length > 0 ? t(locale, 'templatePacksAdded', { profiles: response.added.join(', ') }) : '',
              response.addedStyles.length > 0 ? t(locale, 'templatePacksAddedStyles', { styles: response.addedStyles.join(', ') }) : ''
            ]
              .filter(Boolean)
              .join(' '),
            issues: []
          }
    })

  const remove = (pack: TemplatePackSummary): Promise<void> =>
    run(async () => {
      const response = await window.pecie.invokeSafe('templatePacks:remove', { id: pack.id })
      setPacks(response.packs)
      setPendingRemoval(null)
      return {
        tone: 'success',
        text: t(locale, 'templatePacksRemoved', { title: pack.title }),
        issues: []
      }
    })

  return (
    <section className="context-card template-packs" id={id}>
      <div className="context-card__heading">
        <div>
          <h3 tabIndex={-1}>{t(locale, 'templatePacksTitle')}</h3>
          <p>{t(locale, 'templatePacksBody')}</p>
        </div>
        <Button
          disabled={busy}
          onClick={() => void install()}
          size="sm"
          type="button"
          variant="secondary"
        >
          {t(locale, 'templatePacksInstall')}
        </Button>
      </div>

      <PolicyNotice about="templatePacks" locale={locale} policy={policy} />
      {outcome ? <PackOutcome locale={locale} outcome={outcome} showTechnicalDetails={showTechnicalDetails} /> : null}

      {packs && packs.length === 0 ? <p>{t(locale, 'templatePacksEmpty')}</p> : null}
      <div className="privacy-inventory">
        {orderedPacks.map((pack) => (
          <article className="privacy-item-card" data-pack-id={pack.id} key={pack.id}>
            <div>
              <h4>{pack.title}</h4>
              <p>{t(locale, 'templatePacksPublisher', { publisher: pack.publisher })}</p>
              <p className="template-packs__signature" data-signature={pack.signature}>
                {t(locale, `templatePackSignature_${pack.signature}`)}
              </p>
            </div>
            <div className="privacy-item-card__meta">
              <span>{t(locale, 'templatePacksVersion', { version: pack.version })}</span>
              {pack.compatible ? null : <strong>{t(locale, 'templatePacksIncompatible')}</strong>}
              {pack.blockedByPolicy ? <strong>{t(locale, 'policyBlocked')}</strong> : null}
              {showTechnicalDetails ? <span className="meta-list__mono">{pack.id}</span> : null}
              {showTechnicalDetails ? (
                <span className="meta-list__mono">{pack.license}</span>
              ) : null}
            </div>
            {pack.description ? <p>{pack.description}</p> : null}
            {pack.documentKinds.length > 0 ? (
              <p className="template-packs__kinds">
                {t(locale, 'templatePacksKinds', {
                  kinds: pack.documentKinds.map((kind) => formatTemplateLabel(locale, kind as TemplateId)).join(', ')
                })}
                {fits(pack) ? <strong>{t(locale, 'templatePacksFits')}</strong> : null}
              </p>
            ) : null}
            {!pack.blockedByPolicy && pack.structures.length > 0 ? (
              <p>
                {t(locale, 'templatePacksStructures', {
                  structures: pack.structures.map((structure) => structureText(structure, locale).name).join(', ')
                })}
              </p>
            ) : null}
            <div className="template-packs__actions">
              {currentProjectPath && !pack.blockedByPolicy && pack.exportProfileCount + pack.textStyleCount > 0 ? (
                <Button
                  disabled={busy}
                  onClick={() => void addToProject(pack, currentProjectPath)}
                  size="sm"
                  type="button"
                  variant="primary"
                >
                  {t(locale, 'templatePacksAddToProject')}
                </Button>
              ) : null}
              {pack.previousVersion ? (
                <Button
                  disabled={busy}
                  onClick={() => void restorePrevious(pack)}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t(locale, 'templatePacksRestorePrevious', { version: pack.previousVersion })}
                </Button>
              ) : null}
              <Button
                disabled={busy}
                onClick={() => setPendingRemoval(pack)}
                size="sm"
                type="button"
                variant="secondary"
              >
                {t(locale, 'templatePacksRemove')}
              </Button>
            </div>
          </article>
        ))}
      </div>

      <ConfirmDialog
        body={
          pendingRemoval
            ? t(locale, 'templatePacksRemoveConfirm', { title: pendingRemoval.title })
            : ''
        }
        busy={busy}
        confirmLabel={t(locale, 'templatePacksRemove')}
        locale={locale}
        onCancel={() => setPendingRemoval(null)}
        onConfirm={() => {
          if (pendingRemoval) void remove(pendingRemoval)
        }}
        open={pendingRemoval !== null}
        title={t(locale, 'templatePacksRemoveTitle')}
      />

      <PublisherKeys locale={locale} mayAdd={policy?.allowOtherPublishers !== false} onChange={() => void load()} />
    </section>
  )
}
