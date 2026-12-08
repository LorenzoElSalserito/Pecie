import { describe, expect, it } from 'vitest'

import { DONATION_TIERS, donationUrl, donationUrlFor } from './support'
import type { DonationChoice } from './support'

describe('donation destinations', () => {
  it('offers the established euro tiers and free amount on the existing PayPal account', () => {
    for (const tier of DONATION_TIERS) expect(donationUrlFor(tier)).toBe(`${donationUrl}/${tier}EUR`)
    expect(donationUrlFor('other')).toBe(donationUrl)
  })
  it.each([0, -5, 1, 100, '10', 'https://example.com', null, undefined])('rejects untrusted IPC amount %s', (value) => {
    expect(() => donationUrlFor(value as DonationChoice)).toThrow('Unsupported donation amount.')
  })
})
