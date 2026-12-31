import { useCallback, useEffect, useState } from 'react'

import type { AssistantLaunch, AssistantProject, ListAssistantProjectsResponse, SupportedLocale } from '@pecie/schemas'
import { Banner, SegmentedControl } from '@pecie/ui'

import { useOrganizationPolicy } from '../../hooks/useOrganizationPolicy'
import { t } from '../../i18n'
import { CopyableSnippet } from '../CopyableSnippet'
import { assistantConfig, assistantServerName, type AssistantFormat } from './assistant-config'
import { PolicyNotice } from './PolicyNotice'

/**
 * Which projects an AI assistant on this computer may use, and how to connect one. Every project is
 * off until the person turns it on, and a choice counts at once: it does not wait for Save.
 */
export function AssistantsSection({ id, locale }: { id: string; locale: SupportedLocale }): React.JSX.Element {
  const policy = useOrganizationPolicy()
  const [shared, setShared] = useState<ListAssistantProjectsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** The project just turned on: its instructions open by themselves. */
  const [justShared, setJustShared] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setShared(await window.pecie.invokeSafe('assistants:list', {}))
      setError(null)
    } catch {
      setError(t(locale, 'assistantsLoadFailed'))
    }
  }, [locale])

  useEffect(() => {
    void load()
  }, [load])

  async function choose(project: AssistantProject, access: AssistantProject['access']): Promise<void> {
    if (project.access === access) return
    if (project.access === 'off') setJustShared(project.projectPath)
    try {
      setShared(await window.pecie.invokeSafe('assistants:setAccess', { projectPath: project.projectPath, access }))
      setError(null)
    } catch {
      setError(t(locale, 'assistantsSaveFailed'))
    }
  }

  const projects = shared?.projects ?? []

  return (
    <section className="context-card assistants" id={id}>
      <div className="context-card__heading">
        <div>
          <h3 tabIndex={-1}>{t(locale, 'assistantsTitle')}</h3>
          <p>{t(locale, 'assistantsBody')}</p>
        </div>
      </div>
      {error ? <Banner role="alert">{error}</Banner> : null}
      {!shared && !error ? <Banner>{t(locale, 'loading')}</Banner> : null}
      {shared?.allowed === false ? <PolicyNotice about="assistants" locale={locale} policy={policy} /> : null}
      {shared?.allowed ? (
        <>
          <Banner>{t(locale, 'assistantsNotice')}</Banner>
          {projects.length === 0 ? <p>{t(locale, 'assistantsEmpty')}</p> : null}
          <ul className="assistants__list">
            {projects.map((project) => (
              <li className="privacy-item-card" key={project.projectPath}>
                <div className="assistants__project">
                  <div>
                    <h4>{project.title}</h4>
                    <p className="meta-list__mono">{project.projectPath}</p>
                  </div>
                  <SegmentedControl
                    label={t(locale, 'assistantsAccessLabel', { title: project.title })}
                    onChange={(access) => void choose(project, access)}
                    options={[
                      { value: 'off', label: t(locale, 'assistantsOff') },
                      { value: 'read', label: t(locale, 'assistantsRead') },
                      { value: 'write', label: t(locale, 'assistantsWrite') }
                    ]}
                    value={project.access}
                  />
                </div>
                {project.access === 'off' ? null : (
                  <>
                    <p className="muted-copy">{t(locale, project.access === 'write' ? 'assistantsWriteHint' : 'assistantsReadHint')}</p>
                    <AssistantSetup
                      locale={locale}
                      projectPath={project.projectPath}
                      serverName={assistantServerName(project, projects)}
                      startOpen={justShared === project.projectPath}
                    />
                  </>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  )
}

function AssistantSetup({
  locale,
  projectPath,
  serverName,
  startOpen
}: {
  locale: SupportedLocale
  projectPath: string
  serverName: string
  startOpen: boolean
}): React.JSX.Element {
  const [format, setFormat] = useState<AssistantFormat>('claude')
  const [launch, setLaunch] = useState<AssistantLaunch | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    window.pecie.invokeSafe('assistants:launch', { projectPath }).then(
      (response) => {
        if (active) setLaunch(response)
      },
      () => {
        if (active) setFailed(true)
      }
    )
    return () => {
      active = false
    }
  }, [projectPath])

  return (
    <details className="assistants__setup" open={startOpen || undefined}>
      <summary>{t(locale, 'assistantsConnect')}</summary>
      {failed ? <Banner role="alert">{t(locale, 'assistantsUnavailable')}</Banner> : null}
      {launch ? (
        <div className="assistants__config">
          <SegmentedControl
            label={t(locale, 'assistantsFormatLabel')}
            onChange={setFormat}
            options={[
              { value: 'claude', label: 'Claude Code' },
              { value: 'codex', label: 'Codex' },
              { value: 'json', label: t(locale, 'assistantsOthers') }
            ]}
            value={format}
          />
          <p>{t(locale, `assistantsFormat_${format}`)}</p>
          <CopyableSnippet code={assistantConfig(format, serverName, launch)} locale={locale} />
        </div>
      ) : null}
    </details>
  )
}
