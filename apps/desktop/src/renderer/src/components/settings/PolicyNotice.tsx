import type { OrganizationPolicySummary, SupportedLocale } from '@pecie/schemas'
import { Banner, Icon } from '@pecie/ui'

import { t } from '../../i18n'

/** Says which choices of a section are not up to the person using Pecie, and who made them. */
export function PolicyNotice({
  about,
  locale,
  policy
}: {
  about: 'templatePacks' | 'plugins'
  locale: SupportedLocale
  policy?: OrganizationPolicySummary
}): React.JSX.Element | null {
  if (!policy || policy.status === 'none') return null
  const rules = [
    ...(policy[about] === 'verified' ? [t(locale, about === 'plugins' ? 'policyPluginsVerified' : 'policyPacksVerified')] : []),
    ...(policy[about] === 'none' ? [t(locale, 'policyPluginsNone')] : []),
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
