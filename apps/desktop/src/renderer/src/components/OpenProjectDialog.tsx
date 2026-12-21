import { useEffect, useState } from 'react'

import { Banner, Button, Dialog, Icon } from '@pecie/ui'

import { t } from '../i18n'
import { describeError } from './utils'
import type { OpenProjectDialogProps } from './types'

export function OpenProjectDialog({
  open,
  locale,
  workspaceDirectory,
  recentProjectPaths,
  onClose,
  onOpenProject
}: OpenProjectDialogProps): React.JSX.Element | null {
  const [projectPath, setProjectPath] = useState(workspaceDirectory)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setProjectPath(workspaceDirectory)
      setError(null)
    }
  }, [open, workspaceDirectory])

  if (!open) {
    return null
  }

  const openPath = async (target: string): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await onOpenProject(target)
    } catch (caughtError) {
      setError(describeError(locale, caughtError, 'projectOpenFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} size="compact" icon="folder2-open" title={t(locale, 'openDialogTitle')}>
      <div className="dialog-form">
        <label className="field">
          <span>{t(locale, 'projectPath')}</span>
          <div className="field-with-action">
            <input value={projectPath} onChange={(event) => setProjectPath(event.target.value)} />
            <Button
              onClick={async () => {
                const result = await window.pecie.invokeSafe('path:pickProject', {
                  defaultPath: workspaceDirectory
                })
                if (!result.canceled && result.path) {
                  setProjectPath(result.path)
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

        {recentProjectPaths.length > 0 ? (
          <section className="context-card">
            <h3>{t(locale, 'recentProjects')}</h3>
            <ul className="recent-list">
              {recentProjectPaths.map((recentProjectPath) => (
                <li className="recent-list__item" key={recentProjectPath}>
                  <button className="recent-list__open" disabled={busy} onClick={() => void openPath(recentProjectPath)} type="button">
                    <Icon className="recent-list__icon" name="folder2-open" />
                    <span className="recent-list__copy">
                      <strong>{recentProjectPath.split('/').at(-1)}</strong>
                      <span>{recentProjectPath}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {error ? (
          <Banner tone="error">
            {error}
          </Banner>
        ) : null}

        <div className="dialog-actions">
          <Button onClick={onClose} size="sm" type="button" variant="ghost">
            {t(locale, 'cancel')}
          </Button>
          <Button
            disabled={busy || !projectPath.trim()}
            onClick={() => void openPath(projectPath.trim())}
            size="sm"
            type="button"
          >
            {busy ? t(locale, 'openProject') : t(locale, 'openNow')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
