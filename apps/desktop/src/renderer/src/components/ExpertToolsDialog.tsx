import { useCallback, useEffect, useMemo, useState } from 'react'

import type { AuthorProfile, ExpertHistoryResponse, ExpertLogsResponse, ExpertResetPreviewResponse, SupportedLocale } from '@pecie/schemas'
import { Banner, Button, Dialog, Icon, Tabs } from '@pecie/ui'

import { t } from '../i18n'
import { describeError } from './utils'

export type ExpertToolsTab = 'history' | 'tags' | 'reset' | 'logs'

const shortHash = (hash: string): string => hash.slice(0, 7)

/**
 * Expert mode tools: the project's local history as it is stored (read-only), explicit tags, a
 * guided reset that never erases a commit, and the structured application logs.
 */
export function ExpertToolsDialog({
  open,
  locale,
  initialTab = 'history',
  project,
  authorProfile,
  onClose,
  onProjectReset
}: {
  open: boolean
  locale: SupportedLocale
  initialTab?: ExpertToolsTab
  /** The open project; without one only the logs are available. */
  project: { projectPath: string; title: string } | null
  authorProfile: AuthorProfile
  onClose: () => void
  onProjectReset?: () => Promise<void>
}): React.JSX.Element | null {
  const [tab, setTab] = useState<ExpertToolsTab>(initialTab)
  const [history, setHistory] = useState<ExpertHistoryResponse | null>(null)
  const [logs, setLogs] = useState<ExpertLogsResponse | null>(null)
  const [logLevel, setLogLevel] = useState('')
  const [selectedHash, setSelectedHash] = useState('')
  const [tagName, setTagName] = useState('')
  const [preview, setPreview] = useState<ExpertResetPreviewResponse | null>(null)
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadHistory = useCallback(async () => {
    if (!project) return
    const response = await window.pecie.invokeSafe('expert:history', { projectPath: project.projectPath })
    setHistory(response)
    setSelectedHash((current) => current || response.commits[0]?.hash || '')
  }, [project])

  const loadLogs = useCallback(async () => {
    setLogs(await window.pecie.invokeSafe('expert:logs', { limit: 300 }))
  }, [])

  useEffect(() => {
    if (!open) return
    setTab(project ? initialTab : 'logs')
    setError(null)
    setConfirmation('')
    setTagName('')
    void loadHistory().catch(() => setError(t(locale, 'expertLoadFailed')))
    void loadLogs().catch(() => setError(t(locale, 'expertLoadFailed')))
  }, [initialTab, loadHistory, loadLogs, locale, open, project])

  useEffect(() => {
    setPreview(null)
    setConfirmation('')
    if (!open || tab !== 'reset' || !project || !selectedHash) return
    let active = true
    void window.pecie
      .invokeSafe('expert:resetPreview', { projectPath: project.projectPath, commitHash: selectedHash })
      .then((response) => {
        if (active) setPreview(response)
      })
      .catch(() => {
        if (active) setError(t(locale, 'expertLoadFailed'))
      })
    return () => {
      active = false
    }
  }, [locale, open, project, selectedHash, tab])

  const visibleLogs = useMemo(() => (logs?.entries ?? []).filter((entry) => !logLevel || entry.level === logLevel), [logLevel, logs])
  const selectedCommit = history?.commits.find((commit) => commit.hash === selectedHash) ?? null

  if (!open) return null

  const tabs = [
    ...(project
      ? [
          { value: 'history' as const, label: t(locale, 'expertTabHistory') },
          { value: 'tags' as const, label: t(locale, 'expertTabTags') },
          { value: 'reset' as const, label: t(locale, 'expertTabReset') }
        ]
      : []),
    { value: 'logs' as const, label: t(locale, 'expertTabLogs') }
  ]

  const commitPicker = (
    <label className="field">
      <span>{t(locale, 'expertCommit')}</span>
      <select onChange={(event) => setSelectedHash(event.target.value)} value={selectedHash}>
        {(history?.commits ?? []).map((commit) => (
          <option key={commit.hash} value={commit.hash}>
            {`${shortHash(commit.hash)} · ${commit.label} · ${new Date(commit.createdAt).toLocaleString(locale)}`}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <Dialog icon="code-square" onClose={busy ? undefined : onClose} open={open} size="wide" title={t(locale, 'expertToolsTitle')}>
      <div className="dialog-form expert-tools">
        <Tabs
          activeItemClassName="segmented-control__item--active"
          className="segmented-control expert-tools__tabs"
          itemClassName="segmented-control__item"
          items={tabs}
          label={t(locale, 'expertToolsTitle')}
          onChange={(value) => setTab(value)}
          value={tab}
        />
        {error ? <Banner tone="error">{error}</Banner> : null}

        {tab === 'history' && history ? (
          <section aria-label={t(locale, 'expertTabHistory')} className="expert-tools__panel">
            <p className="muted-copy">{t(locale, 'expertHistoryIntro', { branch: history.branch ?? '—' })}</p>
            {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard (WCAG 2.1.1) */}
            <ol aria-label={t(locale, 'expertTabHistory')} className="expert-history" tabIndex={0}>
              {history.commits.map((commit) => (
                <li className="expert-history__commit" key={commit.hash}>
                  <span aria-hidden="true" className={`expert-history__dot expert-history__dot--${commit.kind}`}></span>
                  <div className="expert-history__body">
                    <div className="expert-history__line">
                      <code>{shortHash(commit.hash)}</code>
                      <strong>{commit.label}</strong>
                      {commit.refs.map((ref) => (
                        <span className="expert-history__ref" key={ref}>
                          {ref}
                        </span>
                      ))}
                    </div>
                    <small>
                      {[t(locale, `expertKind_${commit.kind}`), commit.authorName, new Date(commit.createdAt).toLocaleString(locale), t(locale, 'expertTouchedFiles', { count: String(commit.touchedPaths.length) })].join(' · ')}
                    </small>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {tab === 'tags' && history ? (
          <section aria-label={t(locale, 'expertTabTags')} className="expert-tools__panel">
            {history.tags.length > 0 ? (
              <ul className="expert-tags">
                {history.tags.map((tag) => (
                  <li key={tag.name}>
                    <Icon name="bookmark-star" />
                    <strong>{tag.name}</strong>
                    <code>{shortHash(tag.hash)}</code>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted-copy">{t(locale, 'expertTagsEmpty')}</p>
            )}
            <form
              className="expert-tools__form"
              onSubmit={async (event) => {
                event.preventDefault()
                if (!project) return
                setBusy(true)
                setError(null)
                try {
                  setHistory(await window.pecie.invokeSafe('expert:createTag', { projectPath: project.projectPath, name: tagName.trim(), commitHash: selectedHash }))
                  setTagName('')
                } catch (error) {
                  setError(describeError(locale, error, 'expertTagFailed'))
                } finally {
                  setBusy(false)
                }
              }}
            >
              <label className="field">
                <span>{t(locale, 'expertTagName')}</span>
                <input onChange={(event) => setTagName(event.target.value)} pattern="[A-Za-z0-9][A-Za-z0-9._\-]{0,62}" value={tagName} />
                <small className="field-hint">{t(locale, 'expertTagNameHint')}</small>
              </label>
              {commitPicker}
              <Button disabled={busy || !tagName.trim() || !selectedHash} size="sm" type="submit">
                {t(locale, 'expertTagCreate')}
              </Button>
            </form>
          </section>
        ) : null}

        {tab === 'reset' && history && project ? (
          <section aria-label={t(locale, 'expertTabReset')} className="expert-tools__panel">
            <Banner role="note">{t(locale, 'expertResetIntro')}</Banner>
            {commitPicker}
            {preview ? (
              <>
                <p>{t(locale, 'expertResetChanges', { count: String(preview.changes.length) })}</p>
                <ul className="expert-changes">
                  {preview.changes.map((change) => (
                    <li className={`expert-changes__item expert-changes__item--${change.change}`} key={change.path}>
                      <span>{t(locale, `expertChange_${change.change}`)}</span>
                      <code>{change.path}</code>
                    </li>
                  ))}
                </ul>
                {preview.hasUnsavedWork ? <p className="muted-copy">{t(locale, 'expertResetSafety')}</p> : null}
                <label className="field">
                  <span>{t(locale, 'expertResetConfirm', { title: project.title })}</span>
                  <input autoComplete="off" onChange={(event) => setConfirmation(event.target.value)} value={confirmation} />
                </label>
                <div className="dialog-actions">
                  <Button
                    disabled={busy || confirmation.trim() !== project.title.trim() || !selectedCommit}
                    onClick={async () => {
                      setBusy(true)
                      setError(null)
                      try {
                        await window.pecie.invokeSafe('expert:reset', {
                          projectPath: project.projectPath,
                          commitHash: selectedHash,
                          confirmation,
                          authorProfile
                        })
                        await onProjectReset?.()
                        onClose()
                      } catch (error) {
                        setError(describeError(locale, error, 'expertResetFailed'))
                      } finally {
                        setBusy(false)
                      }
                    }}
                    variant="danger"
                  >
                    {t(locale, 'expertResetAction', { hash: shortHash(selectedHash) })}
                  </Button>
                </div>
              </>
            ) : null}
          </section>
        ) : null}

        {tab === 'logs' ? (
          <section aria-label={t(locale, 'expertTabLogs')} className="expert-tools__panel">
            <div className="expert-tools__form">
              <label className="field">
                <span>{t(locale, 'expertLogLevel')}</span>
                <select onChange={(event) => setLogLevel(event.target.value)} value={logLevel}>
                  <option value="">{t(locale, 'searchFilterAny')}</option>
                  <option value="info">info</option>
                  <option value="warn">warn</option>
                  <option value="error">error</option>
                </select>
              </label>
              <Button onClick={() => void loadLogs()} size="sm" variant="secondary">
                {t(locale, 'expertLogsRefresh')}
              </Button>
              {logs ? (
                <Button onClick={() => void window.pecie.invokeSafe('path:openInFileManager', { path: logs.logsDirectory })} size="sm" variant="ghost">
                  <Icon name="folder2-open" />
                  {t(locale, 'expertOpenLogsFolder')}
                </Button>
              ) : null}
            </div>
            {visibleLogs.length > 0 ? (
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard (WCAG 2.1.1)
              <ol aria-label={t(locale, 'expertTabLogs')} className="expert-logs" tabIndex={0}>
                {visibleLogs.map((entry, index) => (
                  <li className={`expert-logs__entry expert-logs__entry--${entry.level}`} key={`${entry.timestamp}-${index}`}>
                    <time dateTime={entry.timestamp}>{new Date(entry.timestamp).toLocaleString(locale)}</time>
                    <span className="expert-logs__level">{entry.level}</span>
                    <code>{`${entry.category}/${entry.event}`}</code>
                    <span>{entry.message}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted-copy">{t(locale, 'expertLogsEmpty')}</p>
            )}
          </section>
        ) : null}

        <div className="dialog-actions dialog-actions--end">
          <Button disabled={busy} onClick={onClose} size="sm" type="button" variant="ghost">
            {t(locale, 'close')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
