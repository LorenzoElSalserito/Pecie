import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { countWords } from '@pecie/domain'
import { Button, Icon, Select } from '@pecie/ui'

import type { CitationLibraryDiagnostic, ListCitationProfilesResponse } from '@pecie/schemas'

import { localeLabel, t } from '../i18n'
import { donationUrl } from '../support-links'
import { PageDetails } from './PageDetails'
import type { ContextPanelProps, TemplateId } from './types'
import {
  extractDocumentOutline,
  formatFileSize,
  formatNodeType,
  formatPercentage,
  formatSessionDuration,
  citationProfileLabel,
  formatTemplateLabel,
  REVEAL_EDITOR_LINE_EVENT,
  stringAccentColor,
  wordCountText
} from './utils'

function CollapsibleSection({
  title,
  defaultOpen = true,
  children
}: {
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  const [open, setOpen] = useState(defaultOpen)
  const bodyRef = useRef<HTMLDivElement>(null)
  const [measuredHeight, setMeasuredHeight] = useState<number | undefined>(undefined)

  useEffect(() => {
    if (!bodyRef.current) return
    const resizeObserver = new ResizeObserver(() => {
      if (bodyRef.current) {
        setMeasuredHeight(bodyRef.current.scrollHeight)
      }
    })
    resizeObserver.observe(bodyRef.current)
    setMeasuredHeight(bodyRef.current.scrollHeight)
    return () => resizeObserver.disconnect()
  }, [children])

  // A closed section keeps its height animation but takes its controls out of the tab order.
  useEffect(() => {
    bodyRef.current?.toggleAttribute('inert', !open)
  }, [open])

  return (
    <section className="context-section">
      <h3 className="context-section__heading">
        <button className="context-section__toggle" onClick={() => setOpen((v) => !v)} type="button" aria-expanded={open}>
          <span>{title}</span>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} />
        </button>
      </h3>
      <div
        ref={bodyRef}
        className={`context-section__body${open ? '' : ' context-section__body--collapsed'}`}
        style={{ maxHeight: open ? (measuredHeight ?? 'none') : 0 }}
      >
        {children}
      </div>
    </section>
  )
}

function DiagnosticRow({
  label,
  message,
  sourcePath,
  openLabel,
  onOpenSource
}: {
  label: ReactNode
  message: string
  sourcePath: string
  openLabel: string
  onOpenSource: () => void
}) {
  return (
    <div className="attachment-row">
      <div>
        <strong>{label}</strong>
        <span>{message}</span>
        <span>{sourcePath}</span>
      </div>
      <Button onClick={onOpenSource} size="sm" type="button" variant="ghost">
        {openLabel}
      </Button>
    </div>
  )
}

export function ContextPanel({
  locale,
  project,
  manifest,
  selectedNode,
  draftBody,
  writingHubNodes,
  attachments,
  maxAttachmentSizeBytes,
  attachmentsLoading,
  attachmentsBusy,
  timeline,
  timelineLoading,
  pageMarkersSummary,
  onOpenTimelineWorkspace,
  onDefaultCitationProfileChange,
  onOpenWritingHubNode,
  onImportAttachments,
  onOpenAttachmentsDirectory,
  onOpenAttachment,
  onOpenPreviousVersionDiff,
  backlinks,
  pageDetails,
  onUpdatePageDetails,
  onOpenBacklinkPage,
  onOpenResearchNote,
  collapsed,
  onToggleCollapsed
}: ContextPanelProps): React.JSX.Element {
  const openCitationSource = (sourcePath: string): void => {
    void window.pecie.invokeSafe('path:openInFileManager', { path: `${project.projectPath}/${sourcePath}` })
  }
  const contributorMap = useMemo(() => new Map((project.project.authors ?? []).map((author) => [author.id, author])), [project.project.authors])
  const authorshipStats = [...(project.project.authorshipStats ?? [])]
    .map((stat) => ({ ...stat, author: contributorMap.get(stat.authorId) }))
    .filter((entry) => entry.author)
    .sort((left, right) => right.wordCount - left.wordCount)

  const totalWords = countWords(draftBody)
  const outline = useMemo(() => extractDocumentOutline(draftBody), [draftBody])
  const outlineBaseLevel = outline.reduce((lowest, heading) => Math.min(lowest, heading.level), 6)
  const docCount = project.binder.nodes.filter((node) => node.type === 'document').length
  const supportCount = writingHubNodes.length + attachments.length
  const [sessionStartMs] = useState(() => Date.now())
  const [sessionStartWords] = useState(() => totalWords)
  const [sessionDuration, setSessionDuration] = useState('')
  const [touchedDocumentIds, setTouchedDocumentIds] = useState<string[]>([])
  const [citationProfiles, setCitationProfiles] = useState<ListCitationProfilesResponse['profiles']>([])
  const [citationDiagnostics, setCitationDiagnostics] = useState<ListCitationProfilesResponse['diagnostics']>([])
  const [citationLibraryDiagnostics, setCitationLibraryDiagnostics] = useState<CitationLibraryDiagnostic[]>([])
  const [citationLibraryLoading, setCitationLibraryLoading] = useState(false)
  const [citationProfilesLoading, setCitationProfilesLoading] = useState(false)
  const [citationProfilesBusy, setCitationProfilesBusy] = useState(false)
  const [citationDiagnosticsReloadToken, setCitationDiagnosticsReloadToken] = useState(0)
  const latestTimelineEvent = timeline?.snapshot.events[0] ?? null
  const milestoneCount = timeline?.snapshot.events.filter((event) => event.kind === 'milestone').length ?? 0
  const inconsistentTimelineEvents = timeline?.snapshot.events.filter((event) => event.integrity !== 'ok').length ?? 0

  useEffect(() => {
    setSessionDuration(formatSessionDuration(sessionStartMs))
    const interval = window.setInterval(() => {
      setSessionDuration(formatSessionDuration(sessionStartMs))
    }, 30_000)
    return () => window.clearInterval(interval)
  }, [sessionStartMs])

  useEffect(() => {
    if (selectedNode?.type !== 'document' || !selectedNode.documentId) {
      return
    }

    setTouchedDocumentIds((currentIds) =>
      currentIds.includes(selectedNode.documentId as string) ? currentIds : [...currentIds, selectedNode.documentId as string]
    )
  }, [selectedNode])

  useEffect(() => {
    let ignore = false

    setCitationProfilesLoading(true)
    void window.pecie
      .invokeSafe('citations:listProfiles', {
        projectPath: project.projectPath
      })
      .then((response) => {
        if (ignore) {
          return
        }
        setCitationProfiles(response.profiles)
        setCitationDiagnostics(response.diagnostics)
      })
      .finally(() => {
        if (!ignore) {
          setCitationProfilesLoading(false)
        }
      })

    return () => {
      ignore = true
    }
  }, [citationDiagnosticsReloadToken, project.project.defaultCitationProfileId, project.projectPath])

  useEffect(() => {
    let ignore = false

    setCitationLibraryLoading(true)
    void window.pecie
      .invokeSafe('citations:loadLibrary', {
        projectPath: project.projectPath,
        profileId: project.project.defaultCitationProfileId
      })
      .then((response) => {
        if (ignore) {
          return
        }
        setCitationLibraryDiagnostics(response.library.diagnostics)
      })
      .catch(() => {
        if (!ignore) {
          setCitationLibraryDiagnostics([])
        }
      })
      .finally(() => {
        if (!ignore) {
          setCitationLibraryLoading(false)
        }
      })

    return () => {
      ignore = true
    }
  }, [citationDiagnosticsReloadToken, project.project.defaultCitationProfileId, project.projectPath])

  return (
    <aside aria-label={t(locale, 'projectStatus')} className={`workspace-context${collapsed ? ' workspace-context--collapsed' : ''}`}>
      <div className="panel-chrome">
        {!collapsed ? <h2>{t(locale, 'projectStatus')}</h2> : null}
        <button aria-label={collapsed ? t(locale, 'expandSidebar') : t(locale, 'collapseSidebar')} className="panel-toggle" onClick={onToggleCollapsed} type="button">
          <Icon name={collapsed ? 'chevron-double-left' : 'chevron-double-right'} />
        </button>
      </div>

      {collapsed ? null : (
        <>
          <section aria-label={t(locale, 'sessionActiveTitle')} className="context-overview">
            <h3 className="context-overview__title">
              <Icon name="clock" />
              {t(locale, 'sessionActiveTitle')}
            </h3>
            <p className="context-overview__session">
              <span>{sessionDuration || '0m'}</span>
              <span className={totalWords - sessionStartWords >= 0 ? 'editor-footer__session--positive' : 'editor-footer__session--negative'}>
                {totalWords - sessionStartWords >= 0 ? '+' : ''}{wordCountText(locale, totalWords - sessionStartWords)}
              </span>
              <span>{t(locale, 'sessionTouchedDocuments', { count: String(touchedDocumentIds.length) })}</span>
            </p>
            <dl className="context-stats">
              <div>
                <dt>{t(locale, 'wordCount')}</dt>
                <dd>{totalWords.toLocaleString(locale)}</dd>
              </div>
              <div>
                <dt>{t(locale, 'documents')}</dt>
                <dd>{docCount}</dd>
              </div>
              <div>
                <dt>{t(locale, 'contributors')}</dt>
                <dd>{project.project.authors?.length ?? 1}</dd>
              </div>
              <div>
                <dt>{t(locale, 'supportItems')}</dt>
                <dd>{supportCount}</dd>
              </div>
            </dl>

            {pageMarkersSummary ? (
              <div className="context-page-markers-meta" aria-live="polite">
                <strong>{t(locale, 'pageMarkersEstimated')}</strong>
                <span>{pageMarkersSummary.body}</span>
                {pageMarkersSummary.announcement ? <span className="sr-only">{pageMarkersSummary.announcement}</span> : null}
              </div>
            ) : null}

            {authorshipStats.length > 0 ? (
              <div className="context-contribution">
                <h3 className="context-overview__title">{t(locale, 'authorContribution')}</h3>
                <div className="contribution-bar" aria-label={t(locale, 'authorContribution')}>
                  {authorshipStats.map((entry) => (
                    <div
                      className="contribution-bar__segment"
                      key={entry.authorId}
                      style={{ flex: entry.percentage, background: stringAccentColor(entry.author?.name ?? entry.authorId) }}
                      title={`${entry.author?.name}: ${formatPercentage(entry.percentage)}`}
                    ></div>
                  ))}
                </div>
                <ul className="contribution-legend">
                  {authorshipStats.map((entry) => (
                    <li key={entry.authorId}>
                      <span className="contribution-legend__dot" style={{ background: stringAccentColor(entry.author?.name ?? entry.authorId) }}></span>
                      <strong>{entry.author?.name}</strong>
                      <span>{formatPercentage(entry.percentage)} · {wordCountText(locale, entry.wordCount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          {selectedNode?.type === 'document' ? (
            <CollapsibleSection title={t(locale, 'documentOutline')}>
              {outline.length > 0 ? (
                <nav aria-label={t(locale, 'documentOutline')}>
                  <ol className="document-outline">
                    {outline.map((heading) => (
                      <li key={`${heading.line}-${heading.text}`} style={{ '--outline-depth': heading.level - outlineBaseLevel } as React.CSSProperties}>
                        <button
                          className="document-outline__item"
                          onClick={() => window.dispatchEvent(new CustomEvent(REVEAL_EDITOR_LINE_EVENT, { detail: { line: heading.line } }))}
                          type="button"
                        >
                          {heading.text}
                        </button>
                      </li>
                    ))}
                  </ol>
                </nav>
              ) : (
                <p className="muted-copy">{t(locale, 'documentOutlineEmpty')}</p>
              )}
            </CollapsibleSection>
          ) : null}

          {selectedNode?.type === 'document' && pageDetails ? (
            <CollapsibleSection title={t(locale, 'pageDetailsTitle')} defaultOpen={false}>
              <PageDetails locale={locale} onChange={onUpdatePageDetails} page={pageDetails} />
            </CollapsibleSection>
          ) : null}

          {selectedNode?.type === 'document' && backlinks ? (
            <CollapsibleSection title={t(locale, 'backlinksTitle')}>
              {backlinks.pages.length + backlinks.notes.length > 0 ? (
                <ul className="backlink-list">
                  {backlinks.pages.map((page) => (
                    <li key={`page-${page.nodeId}`}>
                      <button className="backlink-list__item" onClick={() => onOpenBacklinkPage(page.nodeId)} type="button">
                        <Icon name="file-earmark-text" />
                        <span>{page.title}</span>
                      </button>
                    </li>
                  ))}
                  {backlinks.notes.map((note) => (
                    <li key={`note-${note.noteId}-${note.relation}`}>
                      <button className="backlink-list__item" onClick={() => onOpenResearchNote(note.noteId)} type="button">
                        <Icon name="journal-text" />
                        <span>{note.title}</span>
                        <small>{t(locale, `researchRelation_${note.relation}`)}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted-copy">{t(locale, 'backlinksEmpty', { title: selectedNode.title })}</p>
              )}
            </CollapsibleSection>
          ) : null}

          {/* ── Project Info (collapsible) ── */}
          <CollapsibleSection title={t(locale, 'projectInfo')} defaultOpen={false}>
            <dl className="meta-list">
              <div><dt>{t(locale, 'projectTitle')}</dt><dd>{project.project.title}</dd></div>
              <div><dt>{t(locale, 'template')}</dt><dd>{formatTemplateLabel(locale, project.project.documentKind as TemplateId)}</dd></div>
              <div><dt>{t(locale, 'projectLanguage')}</dt><dd>{localeLabel(manifest.language as typeof locale)}</dd></div>
              <div><dt>{t(locale, 'primaryAuthor')}</dt><dd>{project.project.author.name}</dd></div>
              <div><dt>{t(locale, 'format')}</dt><dd>{manifest.defaultExportProfile}</dd></div>
              <div><dt>{t(locale, 'citationProfile')}</dt><dd>{project.project.defaultCitationProfileId || 'default'}</dd></div>
              <div><dt>{t(locale, 'privacy')}</dt><dd>{manifest.privacyMode}</dd></div>
            </dl>
          </CollapsibleSection>

          <CollapsibleSection title={t(locale, 'citationProfilesTitle')} defaultOpen={false}>
            <div className="context-card context-card--soft">
              <div className="context-card__heading">
                <h4>{t(locale, 'citationProfilesTitle')}</h4>
                <span className="count-chip">{citationProfiles.length}</span>
              </div>
              <p className="muted-copy">{t(locale, 'citationProfilesBody')}</p>
              <div className="context-card__actions">
                <Button
                  disabled={citationProfilesLoading || citationLibraryLoading}
                  onClick={() => setCitationDiagnosticsReloadToken((current) => current + 1)}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t(locale, 'citationRefreshDiagnostics')}
                </Button>
              </div>
              <Select label={t(locale, 'citationProfile')}
                  disabled={citationProfilesBusy || citationProfilesLoading || citationProfiles.length === 0}
                  onChange={(event) => {
                    const profileId = event.target.value
                    setCitationProfilesBusy(true)
                    void window.pecie
                      .invokeSafe('citations:setDefaultProfile', {
                        projectPath: project.projectPath,
                        profileId
                      })
                      .then(() => {
                        setCitationProfiles((currentProfiles) =>
                          currentProfiles.map((profile) => ({
                            ...profile,
                            isDefault: profile.id === profileId
                          }))
                        )
                        onDefaultCitationProfileChange(profileId)
                      })
                      .finally(() => setCitationProfilesBusy(false))
                  }}
                  value={project.project.defaultCitationProfileId || 'default'}
                >
                  {citationProfiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {citationProfileLabel(locale, profile)}
                    </option>
                  ))}
                </Select>
              {citationProfiles.length > 0 ? (
                <ul className="stack-list stack-list--tight">
                  {citationProfiles.map((profile) => (
                    <li key={profile.id}>
                      <div className="attachment-row">
                        <div>
                          <strong>{citationProfileLabel(locale, profile)}</strong>
                          <span>
                            {profile.id} · {profile.bibliographySourceCount} {t(locale, 'citationSourcesCount')}
                          </span>
                        </div>
                        {profile.isDefault ? <span className="status-pill">{t(locale, 'citationProfileDefault')}</span> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
              {citationProfilesLoading ? <p>{t(locale, 'loading')}</p> : null}
              {citationDiagnostics.length > 0 ? (
                <>
                  <div className="context-card__heading">
                    <h4>{t(locale, 'citationDiagnosticsTitle')}</h4>
                    <span className="count-chip">{citationDiagnostics.length}</span>
                  </div>
                  <ul className="stack-list stack-list--tight">
                    {citationDiagnostics.map((diagnostic) => (
                      <li key={`${diagnostic.profileId ?? 'profile'}:${diagnostic.sourcePath}:${diagnostic.message}`}>
                        <DiagnosticRow
                          label={diagnostic.profileId ?? t(locale, 'citationProfile')}
                          message={diagnostic.message}
                          onOpenSource={() => openCitationSource(diagnostic.sourcePath)}
                          openLabel={t(locale, 'openCitationSource')}
                          sourcePath={diagnostic.sourcePath}
                        />
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p>{t(locale, 'citationDiagnosticsEmpty')}</p>
              )}
              <div className="context-card__heading">
                <h4>{t(locale, 'citationLibraryDiagnosticsTitle')}</h4>
                <span className="count-chip">{citationLibraryDiagnostics.length}</span>
              </div>
              {citationLibraryLoading ? <p>{t(locale, 'loading')}</p> : null}
              {citationLibraryDiagnostics.length > 0 ? (
                <ul className="citation-library-diagnostics stack-list stack-list--tight">
                  {citationLibraryDiagnostics.map((diagnostic, index) => (
                    <li key={`${diagnostic.sourcePath}:${diagnostic.severity}:${index}`}>
                      <DiagnosticRow
                        label={
                          <span
                            className={`citation-library-diagnostic__severity citation-library-diagnostic__severity--${diagnostic.severity}`}
                            data-severity={diagnostic.severity}
                          >
                            {diagnostic.severity === 'error'
                              ? t(locale, 'citationLibraryDiagnosticSeverityError')
                              : t(locale, 'citationLibraryDiagnosticSeverityWarning')}
                          </span>
                        }
                        message={diagnostic.message}
                        onOpenSource={() => openCitationSource(diagnostic.sourcePath)}
                        openLabel={t(locale, 'openCitationSource')}
                        sourcePath={diagnostic.sourcePath}
                      />
                    </li>
                  ))}
                </ul>
              ) : !citationLibraryLoading ? (
                <p>{t(locale, 'citationLibraryDiagnosticsEmpty')}</p>
              ) : null}
            </div>
          </CollapsibleSection>

          {/* ── Support Library (collapsible, open by default) ── */}
          <CollapsibleSection title={t(locale, 'supportLibraryTitle')}>
            <p className="muted-copy">{t(locale, 'supportLibraryBody')}</p>
            <div className="context-card__actions">
              <Button disabled={attachmentsBusy} onClick={onImportAttachments} size="sm" type="button" variant="secondary">{t(locale, 'importAttachment')}</Button>
              <Button onClick={onOpenAttachmentsDirectory} size="sm" type="button" variant="ghost">{t(locale, 'openAttachmentsFolder')}</Button>
              <a className="pecie-btn pecie-btn--ghost pecie-btn--sm" href={donationUrl} rel="noreferrer" target="_blank">
                <Icon name="heart-fill" />
                {t(locale, 'supportByDonating')}
              </a>
            </div>
            <div className="writing-hub-meta">
              <span>{t(locale, 'writingHubLimit', { size: formatFileSize(maxAttachmentSizeBytes, locale) })}</span>
              <strong>{supportCount}</strong>
            </div>
            <div className="support-library-grid">
              <section className="context-card context-card--soft support-library-card">
                <div className="context-card__heading">
                  <h4>{t(locale, 'writingHubNotesTitle')}</h4>
                  <span className="count-chip">{writingHubNodes.length}</span>
                </div>
                <p className="muted-copy">{t(locale, 'writingHubNotesBody')}</p>
                {writingHubNodes.length > 0 ? (
                  <ul className="stack-list stack-list--tight">
                    {writingHubNodes.map((node) => (
                      <li key={node.id}>
                        <button className="link-list-button" onClick={() => onOpenWritingHubNode(node.id)} type="button">
                          <strong>{node.title}</strong>
                          <span>{node.description || node.path || t(locale, 'writingHubNotesBody')}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : <p>{t(locale, 'writingHubEmptyNotes')}</p>}
              </section>
              <section className="context-card context-card--soft support-library-card">
                <div className="context-card__heading">
                  <h4>{t(locale, 'attachmentsSectionTitle')}</h4>
                  <span className="count-chip">{attachments.length}</span>
                </div>
                <p className="muted-copy">{t(locale, 'writingHubUploadsBody')}</p>
                {attachmentsLoading ? (
                  <p>{t(locale, 'loadingAttachments')}</p>
                ) : attachments.length > 0 ? (
                  <ul className="stack-list stack-list--tight">
                    {attachments.map((attachment) => (
                      <li key={attachment.absolutePath}>
                        <div className="attachment-row">
                          <div><strong>{attachment.name}</strong><span>{formatFileSize(attachment.sizeBytes, locale)}</span></div>
                          <Button onClick={() => onOpenAttachment(attachment.absolutePath)} size="sm" type="button" variant="ghost">{t(locale, 'openAttachment')}</Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <p>{t(locale, 'writingHubEmptyUploads')}</p>}
              </section>
            </div>
          </CollapsibleSection>

          <CollapsibleSection title={t(locale, 'timelineTitle')} defaultOpen={false}>
            <div className="context-card context-card--soft">
              <div className="context-card__heading">
                <h4>{t(locale, 'timelineTitle')}</h4>
                <span className="count-chip">{timeline?.snapshot.events.length ?? 0}</span>
              </div>
              <p className="muted-copy">{t(locale, 'timelineBody')}</p>
              <div className="context-metric-row context-metric-row--rich">
                <div className="context-metric-pill">
                  <strong>{milestoneCount}</strong>
                  <span>{t(locale, 'timelineCreateMilestone')}</span>
                </div>
                <div className="context-metric-pill">
                  <strong>{inconsistentTimelineEvents}</strong>
                  <span>{t(locale, 'timelineRepair')}</span>
                </div>
              </div>
              {latestTimelineEvent ? (
                <div className="timeline-compact-event">
                  <span className="status-pill">{latestTimelineEvent.kind}</span>
                  <strong>{latestTimelineEvent.label}</strong>
                  <span>{new Date(latestTimelineEvent.createdAt).toLocaleString(locale)}</span>
                </div>
              ) : null}
              <div className="context-card__actions">
                <Button
                  onClick={onOpenTimelineWorkspace}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t(locale, 'timelineTitle')}
                </Button>
                <Button
                  disabled={!selectedNode || selectedNode.type !== 'document'}
                  onClick={() => void onOpenPreviousVersionDiff()}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  {t(locale, 'comparePreviousVersion')}
                </Button>
              </div>
              {timelineLoading ? <p>{t(locale, 'timelineLoading')}</p> : null}
            </div>
          </CollapsibleSection>

          {/* ── Current Selection (compact) ── */}
          {selectedNode ? (
            <div className="context-selection-bar">
              <Icon name={selectedNode.type === 'folder' ? 'folder2-open' : 'file-earmark-text'} />
              <div>
                <strong>{selectedNode.title}</strong>
                <small>{formatNodeType(locale, selectedNode.type)}</small>
              </div>
            </div>
          ) : null}
        </>
      )}
    </aside>
  )
}
