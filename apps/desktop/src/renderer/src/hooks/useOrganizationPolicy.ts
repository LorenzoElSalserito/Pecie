import { useEffect, useState } from 'react'

import type { OrganizationPolicySummary } from '@pecie/schemas'

/** The rules set for this computer by who manages it; undefined until they are known. */
export function useOrganizationPolicy(): OrganizationPolicySummary | undefined {
  const [policy, setPolicy] = useState<OrganizationPolicySummary>()
  useEffect(() => {
    let active = true
    window.pecie.invokeSafe('policy:get', {}).then(
      (response) => {
        if (active) setPolicy(response)
      },
      () => undefined
    )
    return () => {
      active = false
    }
  }, [])
  return policy
}
