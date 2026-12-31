import type { SupportedLocale } from '@pecie/schemas'

import { t } from '../../i18n'
import type { CitationLibraryStatus } from './types'
import { wordCountText } from '../utils'

export type EditorFooterProps = {
  locale: SupportedLocale
  saveState: string
  statusMessage: string
  wordCount: number
  currentWordGoal: number | undefined
  citationLibraryStatus: CitationLibraryStatus | null
  sessionWordDelta: number
  sessionWordDeltaLabel: string
}

/** The one status line under the text: save state, counts, goal, session delta, citation library. */
export function EditorFooter({
  locale,
  saveState,
  statusMessage,
  wordCount,
  currentWordGoal,
  citationLibraryStatus,
  sessionWordDelta,
  sessionWordDeltaLabel
}: EditorFooterProps): React.JSX.Element {
  return (
    <div className="editor-footer">
      <span className="editor-footer__status" role="status" aria-live="polite">
        <span className={`save-indicator save-indicator--${saveState}`} aria-hidden="true"></span>
        <span>{statusMessage}</span>
      </span>
      <span className="editor-footer__divider" aria-hidden="true"></span>
      <span>
        {currentWordGoal
          ? t(locale, 'wordGoalProgress', { current: String(wordCount), goal: String(currentWordGoal) })
          : wordCountText(locale, wordCount)}
      </span>
      <span className="editor-footer__divider" aria-hidden="true"></span>
      <span className={`editor-footer__session${sessionWordDelta > 0 ? ' editor-footer__session--positive' : sessionWordDelta < 0 ? ' editor-footer__session--negative' : ''}`}>
        {t(locale, 'sessionProgress', { count: sessionWordDeltaLabel })}
      </span>
      {citationLibraryStatus ? (
        <>
          <span className="editor-footer__divider" aria-hidden="true"></span>
          <span>
            {t(locale, 'citationLibraryReady', { count: citationLibraryStatus.entryCount.toLocaleString(locale) })}
            {citationLibraryStatus.diagnosticsCount > 0 ? ` · ${t(locale, 'citationLibraryIssues', { count: citationLibraryStatus.diagnosticsCount.toLocaleString(locale) })}` : ''}
          </span>
        </>
      ) : null}
      <span className="editor-footer__shortcut">Cmd/Ctrl+S</span>
    </div>
  )
}
