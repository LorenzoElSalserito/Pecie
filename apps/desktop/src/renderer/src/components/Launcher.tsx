import type { CSSProperties } from 'react'
import { useEffect, useMemo, useState } from 'react'

import { slugify } from '@pecie/domain'
import type { TemplatePackSummary } from '@pecie/schemas'
import { Banner, Button, Icon, IconButton, Tooltip, type IconName } from '@pecie/ui'

import appIcon from '../asset/Icon.svg'
import { SUPPORTED_LOCALES, localeLabel, t } from '../i18n'
import { donationUrl } from '../support-links'
import type { LauncherProps, TemplateId } from './types'
import { templateIds } from './types'
import {
  defaultComposer,
  describeError,
  formatTemplateBestFor,
  formatTemplateDescription,
  formatTemplateLabel,
  formatTemplateOutcome,
  formatTemplateStructure,
  getGreeting,
  INSTALLED_PACKS_EVENT,
  stringAccentColor,
  structureText
} from './utils'

const templateIcons: Record<TemplateId, IconName> = {
  blank: 'plus-square',
  thesis: 'mortarboard',
  paper: 'journal-text',
  book: 'book',
  manual: 'journal-code',
  journal: 'newspaper',
  article: 'file-earmark-richtext',
  videoScript: 'camera-video',
  screenplay: 'film'
}

export function Launcher({
  settings,
  quickResume,
  recentProjects,
  onForgetRecentProject,
  onOpenGuide,
  onOpenInfo,
  onOpenProjectLibrary,
  onOpenProjectDialog,
  onOpenSettings,
  onOpenRecentProject,
  onProjectCreated
}: LauncherProps): React.JSX.Element {
  const locale = settings.locale
  const [draft, setDraft] = useState(() => defaultComposer(settings))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [titleExampleIndex, setTitleExampleIndex] = useState(0)
  const [packs, setPacks] = useState<TemplatePackSummary[]>([])

  useEffect(() => {
    let active = true
    const load = (): void => {
      // Pecie's own templates stay available when the packs cannot be read.
      window.pecie.invokeSafe('templatePacks:list', {}).then(
        (response) => active && setPacks(response.packs),
        () => active && setPacks([])
      )
    }
    load()
    window.addEventListener(INSTALLED_PACKS_EVENT, load)
    return () => {
      active = false
      window.removeEventListener(INSTALLED_PACKS_EVENT, load)
    }
  }, [])

  useEffect(() => {
    setDraft((currentDraft) => ({
      ...currentDraft,
      directory: settings.workspaceDirectory,
      language: settings.locale
    }))
  }, [settings.locale, settings.workspaceDirectory])

  const recentSummaries = settings.recentProjectPaths.map(
    (projectPath) => recentProjects.find((entry) => entry.projectPath === projectPath) ?? { projectPath, available: true }
  )
  const lastRecent = recentSummaries[0]?.available ? recentSummaries[0] : null
  const lastProject = lastRecent?.projectPath ?? null
  const lastProjectName = lastRecent?.title ?? lastProject?.split('/').at(-1) ?? ''
  const formatOpenedAt = (value: string): string =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  const greeting = getGreeting(locale)
  const quickResumeDetails = quickResume && quickResume.projectPath === lastProject ? quickResume : undefined
  const quickResumeDate = quickResumeDetails
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(new Date(quickResumeDetails.lastEditedAt))
    : null
  const packStructures = useMemo(
    () =>
      packs
        .filter((pack) => pack.compatible && pack.signature !== 'invalid' && !pack.blockedByPolicy)
        .flatMap((pack) => pack.structures.map((structure) => ({ pack, structure, ...structureText(structure, locale) }))),
    [locale, packs]
  )
  // A structure whose pack was removed in the meantime is no longer chosen.
  const selectedStructure = packStructures.find(
    ({ pack, structure }) => pack.id === draft.packStructure?.packId && structure.id === draft.packStructure.structureId
  )
  const selectedTemplateGuidance = useMemo(
    () => ({
      label: formatTemplateLabel(locale, draft.template),
      bestFor: formatTemplateBestFor(locale, draft.template),
      structure: formatTemplateStructure(locale, draft.template),
      outcome: formatTemplateOutcome(locale, draft.template)
    }),
    [draft.template, locale]
  )
  const titleExamples = useMemo(
    () => [
      t(locale, 'projectTitleExample1'),
      t(locale, 'projectTitleExample2'),
      t(locale, 'projectTitleExample3'),
      t(locale, 'projectTitleExample4'),
      t(locale, 'projectTitleExample5')
    ],
    [locale]
  )

  useEffect(() => {
    if (draft.title.trim()) {
      return
    }

    const interval = window.setInterval(() => {
      setTitleExampleIndex((current) => (current + 1) % titleExamples.length)
    }, 3200)

    return () => window.clearInterval(interval)
  }, [draft.title, titleExamples.length])

  return (
    <main className="launcher-shell">
      <section className="launcher-main">
        {/* ── Hero + Quick Resume ── */}
        <div className="launcher-main__header">
          <div className="launcher-hero">
            <div className="launcher-hero__brand">
              <img alt="" className="brand-mark launcher-brand-mark fade-in-up" src={appIcon} />
              <div className="launcher-hero__copy">
                <p className="launcher-hero__greeting fade-in-up">{greeting}</p>
                <h1 className="launcher-hero__tagline fade-in-up">{t(locale, 'heroTagline')}</h1>
                <p className="launcher-hero__subtitle fade-in-up">{t(locale, 'heroSubtitle')}</p>
              </div>
            </div>
          </div>
          <div className="launcher-main__actions">
            <div className="launcher-action-toolbar" aria-label={t(locale, 'workflowHighlights')}>
              <div className="launcher-main__action-group">
                <Tooltip content={t(locale, 'manageProjects')} placement="bottom">
                  <IconButton aria-label={t(locale, 'manageProjects')} className="launcher-action-button" variant="secondary" onClick={onOpenProjectLibrary} size="sm" title={undefined}>
                    <Icon name="archive" />
                  </IconButton>
                </Tooltip>
                <Tooltip content={t(locale, 'openExisting')} placement="bottom">
                  <IconButton aria-label={t(locale, 'openExisting')} className="launcher-action-button" variant="secondary" data-tutorial-id="launcher-open-project" onClick={onOpenProjectDialog} size="sm" title={undefined}>
                    <Icon name="folder2-open" />
                  </IconButton>
                </Tooltip>
              </div>
              <div className="launcher-main__action-group launcher-main__action-group--minor">
                <Tooltip content={t(locale, 'quickGuideTitle')} placement="bottom">
                  <IconButton aria-label={t(locale, 'quickGuideTitle')} className="launcher-action-button" onClick={onOpenGuide} size="sm" title={undefined}>
                    <Icon name="book" />
                  </IconButton>
                </Tooltip>
                <Tooltip content={t(locale, 'info')} placement="bottom">
                  <IconButton aria-label={t(locale, 'info')} className="launcher-action-button" onClick={onOpenInfo} size="sm" title={undefined}>
                    <Icon name="info-circle" />
                  </IconButton>
                </Tooltip>
                <Tooltip content={t(locale, 'settings')} placement="bottom">
                  <IconButton aria-label={t(locale, 'settings')} className="launcher-action-button" data-tutorial-id="launcher-open-settings" onClick={onOpenSettings} size="sm" title={undefined}>
                    <Icon name="gear" />
                  </IconButton>
                </Tooltip>
              </div>
            </div>
            <section className="context-card context-card--soft launcher-author-card">
              <div className="section-heading section-heading--compact launcher-author-card__header">
                <h2>{t(locale, 'authorProfileReady')}</h2>
              </div>
              <dl className="meta-list">
                <div>
                  <dt>{t(locale, 'authorName')}</dt>
                  <dd>{settings.authorProfile.name}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'authorRole')}</dt>
                  <dd>{t(locale, `role${settings.authorProfile.role[0].toUpperCase()}${settings.authorProfile.role.slice(1)}`)}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'institution')}</dt>
                  <dd>{settings.authorProfile.institutionName || '—'}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'department')}</dt>
                  <dd>{settings.authorProfile.department || '—'}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>

        {/* ── Quick Resume Banner ── */}
        {lastProject ? (
          <button
            className="quick-resume-banner"
            onClick={() => void onOpenRecentProject(lastProject)}
            type="button"
          >
            <div className="quick-resume-banner__copy">
              <span className="quick-resume-banner__label">{t(locale, 'quickResume')}</span>
              <strong title={lastProjectName}>{lastProjectName}</strong>
              {quickResumeDetails ? (
                <>
                  <span className="quick-resume-banner__snippet">{quickResumeDetails.lastEditedSnippet}</span>
                  {quickResumeDate ? <time className="quick-resume-banner__date">{quickResumeDate}</time> : null}
                </>
              ) : null}
            </div>
            <span className="quick-resume-banner__cta">
              {t(locale, 'continueWriting')}
              <Icon name="arrow-right" />
            </span>
          </button>
        ) : null}

        {/* ── Project Composer ── */}
        <div className="launcher-composer">
          <div className="launcher-composer__main">
            <section className="context-card context-card--soft">
              <div className="section-heading section-heading--compact">
                <h2>{t(locale, 'projectBasicsTitle')}</h2>
              </div>
              <div className="dialog-form">
                <div className="field-grid field-grid--single">
                  <label className="field">
                    <span>{t(locale, 'projectTitle')}</span>
                    <div className="field-input-shell">
                      <input
                        data-tutorial-id="launcher-project-title"
                        className="field-input--hero"
                        placeholder=""
                        value={draft.title}
                        onChange={(event) =>
                          setDraft((currentDraft) => ({
                            ...currentDraft,
                            title: event.target.value,
                            projectName:
                              !currentDraft.projectName || currentDraft.projectName === slugify(currentDraft.title)
                                ? slugify(event.target.value)
                                : currentDraft.projectName
                          }))
                        }
                      />
                      {!draft.title.trim() ? (
                        <span
                          aria-hidden="true"
                          className="field-input-shell__placeholder field-input-shell__placeholder--animated"
                          key={`${locale}-${titleExampleIndex}`}
                        >
                          {titleExamples[titleExampleIndex]}
                        </span>
                      ) : null}
                    </div>
                  </label>
                </div>

                {/* ── Template Picker Cards ── */}
                <div className="field">
                  <span>{t(locale, 'template')}</span>
                  <div
                    className="template-card-grid"
                    role="radiogroup"
                    aria-label={t(locale, 'template')}
                    data-tutorial-id="launcher-template-picker"
                  >
                    {templateIds.map((templateId) => (
                      <button
                        key={templateId}
                        aria-checked={!selectedStructure && draft.template === templateId}
                        className={`template-card${!selectedStructure && draft.template === templateId ? ' template-card--selected' : ''}`}
                        onClick={() => setDraft({ ...draft, template: templateId, packStructure: undefined })}
                        role="radio"
                        type="button"
                      >
                        <Icon className="template-card__icon" name={templateIcons[templateId]} />
                        <strong>{formatTemplateLabel(locale, templateId)}</strong>
                        <small>{formatTemplateDescription(locale, templateId)}</small>
                      </button>
                    ))}
                    {packStructures.map(({ pack, structure, name, description }) => {
                      const selected = selectedStructure?.pack.id === pack.id && selectedStructure.structure.id === structure.id
                      return (
                        <button
                          key={`${pack.id}/${structure.id}`}
                          aria-checked={selected}
                          className={`template-card${selected ? ' template-card--selected' : ''}`}
                          data-structure-id={structure.id}
                          onClick={() => setDraft({ ...draft, packStructure: { packId: pack.id, structureId: structure.id } })}
                          role="radio"
                          type="button"
                        >
                          <Icon className="template-card__icon" name={templateIcons[structure.documentKind]} />
                          <strong>{name}</strong>
                          {description ? <small>{description}</small> : null}
                          <small className="template-card__source">{pack.title}</small>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="field-grid">
                  <label className="field">
                    <span>{t(locale, 'projectLanguage')}</span>
                    <select value={draft.language} onChange={(event) => setDraft({ ...draft, language: event.target.value as typeof draft.language })}>
                      {SUPPORTED_LOCALES.map((supportedLocale) => (
                        <option key={supportedLocale} value={supportedLocale}>
                          {localeLabel(supportedLocale)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="field launcher-cta-field">
                    <span aria-hidden="true">&nbsp;</span>
                    <Button
                      data-tutorial-id="launcher-create-project"
                      disabled={busy || !draft.title.trim() || !draft.projectName.trim() || !draft.directory.trim()}
                      onClick={async () => {
                        setBusy(true)
                        setError(null)
                        try {
                          const project = await window.pecie.invokeSafe('project:create', {
                            directory: draft.directory,
                            projectName: draft.projectName.trim(),
                            title: draft.title.trim(),
                            language: draft.language,
                            template: selectedStructure?.structure.documentKind ?? draft.template,
                            packStructure: selectedStructure ? draft.packStructure : undefined,
                            authorProfile: settings.authorProfile
                          })
                          onProjectCreated(project)
                        } catch (caughtError) {
                          setError(describeError(locale, caughtError, 'projectCreateFailed'))
                        } finally {
                          setBusy(false)
                        }
                      }}
                      size="lg"
                      type="button"
                    >
                      <Icon name="pen" />
                      {busy ? t(locale, 'createProject') : t(locale, 'startWriting')}
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {error ? (
          <Banner tone="error">
            {error}
          </Banner>
        ) : null}
      </section>

      <aside className="launcher-side">
        <section className="context-card context-card--soft">
          <div className="section-heading section-heading--compact">
            <h2>{t(locale, 'projectDestinationTitle')}</h2>
          </div>
          <div className="dialog-form">
            <div className="field-grid field-grid--single">
              <label className="field">
                <span>{t(locale, 'destinationDirectory')}</span>
                <div className="field-with-action">
                  <input
                    data-tutorial-id="launcher-destination-directory"
                    value={draft.directory}
                    onChange={(event) => setDraft({ ...draft, directory: event.target.value })}
                  />
                  <Button
                    onClick={async () => {
                      const result = await window.pecie.invokeSafe('path:pickDirectory', {
                        defaultPath: draft.directory || settings.workspaceDirectory
                      })
                      if (!result.canceled && result.path) {
                        setDraft({ ...draft, directory: result.path })
                      }
                    }}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {t(locale, 'browse')}
                  </Button>
                </div>
              </label>

              <label className="field">
                <span>{t(locale, 'projectFolderName')}</span>
                <input value={draft.projectName} onChange={(event) => setDraft({ ...draft, projectName: event.target.value })} />
                <small className="field-hint">{`${draft.projectName || 'project'}.pe`}</small>
              </label>

              <div className="context-card">
                <h3>{t(locale, 'workspaceCurrent')}</h3>
                <p className="meta-list__mono">{settings.workspaceDirectory}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="context-card context-card--soft template-guidance-card" aria-live="polite">
          <div className="section-heading section-heading--compact">
            <h2>{selectedStructure?.name ?? selectedTemplateGuidance.label}</h2>
          </div>
          {selectedStructure ? (
            <dl className="meta-list">
              {selectedStructure.description ? (
                <div>
                  <dt>{t(locale, 'templateGuidanceDescription')}</dt>
                  <dd>{selectedStructure.description}</dd>
                </div>
              ) : null}
              <div>
                <dt>{t(locale, 'templateGuidanceKind')}</dt>
                <dd>{formatTemplateLabel(locale, selectedStructure.structure.documentKind)}</dd>
              </div>
              <div>
                <dt>{t(locale, 'templateGuidancePack')}</dt>
                <dd>{selectedStructure.pack.title}</dd>
                <dd>{t(locale, 'templatePacksPublisher', { publisher: selectedStructure.pack.publisher })}</dd>
                <dd>{t(locale, `templatePackSignature_${selectedStructure.pack.signature}`)}</dd>
              </div>
            </dl>
          ) : (
            <dl className="meta-list">
              <div>
                <dt>{t(locale, 'templateGuidanceBestFor')}</dt>
                <dd>{selectedTemplateGuidance.bestFor}</dd>
              </div>
              <div>
                <dt>{t(locale, 'templateGuidanceStructure')}</dt>
                <dd>{selectedTemplateGuidance.structure}</dd>
              </div>
              <div>
                <dt>{t(locale, 'templateGuidanceOutcome')}</dt>
                <dd>{selectedTemplateGuidance.outcome}</dd>
              </div>
            </dl>
          )}
        </section>

        <section className="context-card context-card--soft">
          <div className="section-heading section-heading--compact">
            <h2>{t(locale, 'recentProjects')}</h2>
          </div>
          {recentSummaries.length > 0 ? (
            <ul className="recent-list">
              {recentSummaries.map((recent, index) => {
                const folderName = recent.projectPath.split('/').at(-1) ?? recent.projectPath
                const name = recent.title ?? folderName
                return (
                  <li
                    className={`recent-list__item${recent.available ? '' : ' recent-list__item--unavailable'}`}
                    key={recent.projectPath}
                    style={{ '--recent-accent': stringAccentColor(folderName) } as CSSProperties}
                  >
                    <button
                      aria-describedby={recent.available ? undefined : `recent-unavailable-${index}`}
                      className="recent-list__open"
                      disabled={!recent.available}
                      onClick={() => void onOpenRecentProject(recent.projectPath)}
                      type="button"
                    >
                      <Icon className="recent-list__icon" name="folder2-open" />
                      <span className="recent-list__copy">
                        <strong>{name}</strong>
                        <span>{recent.projectPath}</span>
                        {recent.available ? (
                          recent.lastOpenedAt ? (
                            <span>{t(locale, 'recentLastOpened', { date: formatOpenedAt(recent.lastOpenedAt) })}</span>
                          ) : null
                        ) : (
                          <span className="recent-list__status" id={`recent-unavailable-${index}`}>
                            {t(locale, 'recentUnavailable')}
                          </span>
                        )}
                      </span>
                    </button>
                    <IconButton
                      className="recent-list__forget"
                      aria-label={t(locale, 'recentForget', { project: name })}
                      onClick={() => void onForgetRecentProject(recent.projectPath)}
                      size="sm"
                    >
                      <Icon name="x-lg" />
                    </IconButton>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p>{t(locale, 'noRecentProjects')}</p>
          )}
          <div className="context-card__actions">
            <a className="pecie-btn pecie-btn--ghost pecie-btn--sm" href={donationUrl} rel="noreferrer" target="_blank">
              <Icon name="heart-fill" />
              {t(locale, 'supportByDonating')}
            </a>
          </div>
        </section>

      </aside>
    </main>
  )
}
