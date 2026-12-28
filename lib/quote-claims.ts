import { CREDENTIALS, type CredentialType } from '@/lib/credentials'

// Registrations a quote claims in its own words, compared with what Hobwell has verified for that business.
// Run on the trade's original text server-side, so blinding a quote never hides a claim from this check.

const CLAIMS: [CredentialType, RegExp][] = [
  ['gas_safe', /\bgas\s*safe\b/i],
  ['electrical', /\b(niceic|napit|elecsa|stroma|part\s*p)\b/i],
  ['oftec', /\boftec\b/i],
  ['hetas', /\bhetas\b/i],
  ['f_gas', /\bf[\s-]?gas\b/i],
  ['waste_carrier', /\bwaste\s+carrier/i],
  ['trustmark', /\btrust\s?mark\b/i],
  ['mcs', /\bMCS\b|\bmcs[\s-]?(certified|accredited|registered|approved)\b/],
]

/** Short labels ("Gas Safe") for registrations the text mentions that aren't verified and in date for this business. */
export function uncheckedClaims(text: string | null, verified: Set<string>) {
  if (!text) return []
  return CLAIMS.filter(([type, pattern]) => pattern.test(text) && !verified.has(type)).map(([type]) => CREDENTIALS[type].short)
}
