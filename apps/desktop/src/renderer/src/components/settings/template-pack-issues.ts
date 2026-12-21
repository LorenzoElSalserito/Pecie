import type { PackIssueCode } from '@pecie/pack-contract'
import type { TemplatePackIssue } from '@pecie/schemas'

import type { Dictionary } from '../../i18n'

/** What a refused pack means for the person installing it, one sentence per kind of problem. */
const ISSUE_MESSAGES: Record<
  | PackIssueCode
  | 'incompatible'
  | 'publisher-changed'
  | 'invalid-export-profile'
  | 'profile-exists'
  | 'plugin-exists'
  | 'file-changed'
  | 'policy-unverified'
  | 'policy-plugins',
  keyof Dictionary
> = {
  'not-an-archive': 'templatePackProblemNotAPack',
  'invalid-json': 'templatePackProblemNotAPack',
  'missing-manifest': 'templatePackProblemNotAPack',
  'archive-too-large': 'templatePackProblemTooLarge',
  'unsafe-path': 'templatePackProblemUnsafe',
  'not-a-regular-file': 'templatePackProblemUnsafe',
  'undeclared-file': 'templatePackProblemUnsafe',
  'missing-file': 'templatePackProblemDamaged',
  'size-mismatch': 'templatePackProblemDamaged',
  'hash-mismatch': 'templatePackProblemDamaged',
  'invalid-signature': 'templatePackProblemSignature',
  'publisher-changed': 'templatePackProblemPublisherChanged',
  'unsupported-format-version': 'templatePackProblemNewerFormat',
  incompatible: 'templatePackProblemNewerFormat',
  'not-an-object': 'templatePackProblemInvalid',
  'wrong-format': 'templatePackProblemNotAPack',
  'missing-field': 'templatePackProblemInvalid',
  'wrong-type': 'templatePackProblemInvalid',
  'invalid-id': 'templatePackProblemInvalid',
  'invalid-version': 'templatePackProblemInvalid',
  'invalid-range': 'templatePackProblemInvalid',
  'invalid-license': 'templatePackProblemInvalid',
  'invalid-hash': 'templatePackProblemInvalid',
  'duplicate-path': 'templatePackProblemInvalid',
  'duplicate-id': 'templatePackProblemInvalid',
  'unknown-value': 'templatePackProblemInvalid',
  'unknown-reference': 'templatePackProblemInvalid',
  'out-of-page': 'templatePackProblemInvalid',
  'negative-size': 'templatePackProblemInvalid',
  'font-not-a-font-asset': 'templatePackProblemInvalid',
  'invalid-export-profile': 'templatePackProblemInvalid',
  'profile-exists': 'templatePackProblemProfileExists',
  'plugin-exists': 'pluginPackProblemExists',
  'file-changed': 'pluginPackProblemFileChanged',
  'policy-unverified': 'policyProblemUnverified',
  'policy-plugins': 'policyPluginsNone'
}

export function templatePackIssueMessages(
  issues: TemplatePackIssue[],
  notAPack: keyof Dictionary = 'templatePackProblemNotAPack'
): (keyof Dictionary)[] {
  const keys = issues.map(
    (issue) => ISSUE_MESSAGES[issue.code as PackIssueCode] ?? 'templatePackProblemInvalid'
  )
  // The other problems of a file of the wrong kind only follow from that one.
  if (keys.includes('templatePackProblemNotAPack')) return [notAPack]
  return [...new Set(keys)]
}
