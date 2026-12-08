export const DONATION_TIERS = [5, 10, 25, 50] as const
export type DonationChoice = (typeof DONATION_TIERS)[number] | 'other'
export const SUGGESTED_DONATION: DonationChoice = 10
export const donationUrl = 'https://www.paypal.com/paypalme/lorenzodemarco92'

/** Payment destinations are fixed; IPC callers can only choose an offered amount. */
export function donationUrlFor(choice: DonationChoice): string {
  if (choice === 'other') return donationUrl
  if (!DONATION_TIERS.includes(choice)) throw new Error('Unsupported donation amount.')
  return `${donationUrl}/${choice}EUR`
}
