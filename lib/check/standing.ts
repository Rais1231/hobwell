import type { CompanyProfile } from '@/lib/check/companies-house'

// What the Companies House register says about whether a company is still trading, in the register's own terms.
// Shared by the daily check that pauses businesses on Hobwell (lib/company-watch.ts) and the company check pages.

const CEASED_STATUS: Record<string, string> = {
  dissolved: 'has been dissolved',
  liquidation: 'is in liquidation',
  receivership: 'is in receivership',
  administration: 'is in administration',
  'insolvency-proceedings': 'is in insolvency proceedings',
  'voluntary-arrangement': 'is in a voluntary arrangement with its creditors',
  'converted-closed': 'has been closed',
  closed: 'has been closed',
  removed: 'has been removed from the register',
}
const CEASED_DETAIL: Record<string, string> = {
  'active-proposal-to-strike-off': 'is being struck off the register',
}

export type Standing = { blocked: boolean; status: string; reason: string | null }

/** A number that isn't on the register at all counts as blocked too. */
export function standingFrom(profile: CompanyProfile | null): Standing {
  if (!profile) return { blocked: true, status: 'not-found', reason: 'isn’t on the Companies House register' }
  const status = profile.company_status ?? 'unknown'
  const detail = profile.company_status_detail ?? ''
  const reason = CEASED_DETAIL[detail] ?? CEASED_STATUS[status] ?? null
  return { blocked: Boolean(reason), status: detail ? `${status}:${detail}` : status, reason }
}

// SIC codes for the trades Hobwell covers: construction (41–43), cleaning (812) and landscaping (813).
const TRADE_SIC = /^(41|42|43|812|813)/
export const isTradeCompany = (sic: string[] = []) => sic.some(code => TRADE_SIC.test(code))
