import type { SupportedLocale, TemplatePackIssue } from '@pecie/schemas'

import { t, type Dictionary } from '../../i18n'
import { templatePackIssueMessages } from './template-pack-issues'

export type Outcome = { tone: 'success' | 'error'; text: string; issues: TemplatePackIssue[] }

/** What an action on a pack led to: the sentence, the reasons of a refusal and, for experts, their codes. */
export function PackOutcome({
  locale,
  outcome,
  showTechnicalDetails,
  notAPack
}: {
  locale: SupportedLocale
  outcome: Outcome
  showTechnicalDetails: boolean
  /** Said when the file is no pack of the expected kind. */
  notAPack?: keyof Dictionary
}): React.JSX.Element {
  return (
    <div
      className={`message-box template-pack-outcome${outcome.tone === 'error' ? ' message-box--error' : ''}`}
      role={outcome.tone === 'error' ? 'alert' : 'status'}
    >
      <p>{outcome.text}</p>
      {outcome.issues.length > 0 ? (
        <ul>
          {templatePackIssueMessages(outcome.issues, notAPack).map((key) => (
            <li key={key}>{t(locale, key)}</li>
          ))}
        </ul>
      ) : null}
      {showTechnicalDetails && outcome.issues.length > 0 ? (
        <ul className="meta-list__mono">
          {outcome.issues.map((issue, index) => (
            <li key={`${issue.code}-${issue.path}-${index}`}>
              {issue.code} {issue.path}
              {issue.detail ? ` (${issue.detail})` : ''}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
