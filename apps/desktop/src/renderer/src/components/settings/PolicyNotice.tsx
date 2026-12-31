import type { OrganizationPolicySummary, SupportedLocale } from '@pecie/schemas'
import { Banner, Icon } from '@pecie/ui'

import { t } from '../../i18n'

/** Says which choices of a section are not up to the person using Pecie, and who made them. */
export function PolicyNotice({
  about,
  locale,
  policy
}: {
  about: 'templatePacks' | 'plugins' | 'assistants'
  locale: SupportedLocale
  policy?: OrganizationPolicySummary
}): React.JSX.Element | null {
  if (!policy || policy.status === 'none') return null
  // Whoever shows this notice about assistants knows they are kept out: nothing else can be said of them.
  const choice = about === 'assistants' ? 'none' : policy[about]
  const rules = [
    ...(choice === 'verified' ? [t(locale, about === 'plugins' ? 'policyPluginsVerified' : 'policyPacksVerified')] : []),
    ...(choice === 'none' ? [t(locale, about === 'assistants' ? 'policyAssistantsNone' : 'policyPluginsNone')] : []),
    ...(about === 'templatePacks' && !policy.allowOtherPublishers ? [t(locale, 'policyPublishersFixed')] : [])
  ]
  if (policy.status === 'active' && rules.length === 0) return null
  return (
    <Banner className="policy-notice" data-policy={policy.status}>
      <Icon name="shield-lock" />
      <span className="policy-notice__text">
        <strong>
          {policy.status === 'unreadable'
            ? t(locale, 'policyUnreadable')
            : t(locale, 'policyManaged', { organization: policy.organization })}
        </strong>
        {rules.map((rule) => (
          <span key={rule}>{rule}</span>
        ))}
      </span>
    </Banner>
  )
}
