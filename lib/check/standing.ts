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

// Company pages open for every UK limited company, but search engines are only asked to index the sectors Hobwell
// serves: the trades above, accountants (69201–69203), and web and software developers (62012 software, 62020 IT
// consultancy, 62090 other IT, 63110 hosting, 63120 web portals, 74100 design).
const INDEXED_SIC = new Set(['69201', '69202', '69203', '62012', '62020', '62090', '63110', '63120', '74100'])
export const isIndexedSector = (sic: string[] = []) => isTradeCompany(sic) || sic.some(code => INDEXED_SIC.has(code))
