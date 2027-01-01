import 'server-only'
import { getProfile } from '@/lib/check/companies-house'
import { CHECK_MARK_SVG, CHECK_MARK_VIEWBOX } from '@/lib/hob-mark'
import type { OpenTrade } from '@/lib/open-standard'
import { workRecords } from '@/lib/signoffs'

// The live accountability badge a business puts on its website, quotes and email signature. Only businesses
// listed on Hobwell (opted in, ID and insurance checked) have one, so the badge always means something.
//
// Every fact on it comes from a source the business can't edit:
//   - "Active Ltd · 7 years trading": the Companies House register, re-read at most daily.
//   - "ID & insurance checked": Hobwell's own checks against the official sources.
//   - Jobs: jobs chosen through Hobwell that went ahead, and jobs arranged directly that the customer confirmed
//     were done, through quote links or sign-off records (both from lib/open-standard.ts, last 12 months).
//   - Promises kept: published records the customer signed off as done as promised, or put right.

/** `track` is null until the business has jobs to show; the checks are always in the badge's heading. */
export type BadgeFacts = { name: string; company: string | null; track: string | null; label: string }

export const BADGE_HEADING = 'ID & INSURANCE CHECKED BY HOBWELL'

const COMPANY_KIND: Record<string, string> = { ltd: 'Ltd', plc: 'plc', llp: 'LLP', 'private-limited-guarant-nsc': 'Ltd', 'private-limited-guarant-nsc-limited-exemption': 'Ltd' }

function yearsTrading(incorporated: string) {
  const years = Math.floor((Date.now() - Date.parse(`${incorporated}T00:00:00Z`)) / (365.25 * 86_400_000))
  return years < 1 ? 'under a year trading' : `${years} year${years === 1 ? '' : 's'} trading`
}

export async function badgeFacts(trade: OpenTrade): Promise<BadgeFacts> {
  let company: string | null = null
  if (trade.companyNumber) {
    const profile = await getProfile(trade.companyNumber).catch(() => null)
    // Only "active" is shown. Listed businesses whose company stops trading drop off Hobwell (lib/company-watch.ts).
    if (profile?.ok && profile.data.company_status === 'active') {
      const kind = COMPANY_KIND[profile.data.type ?? ''] ?? 'company'
      company = [`Active ${kind}`, profile.data.date_of_creation ? yearsTrading(profile.data.date_of_creation) : null].filter(Boolean).join(' · ')
      company = company.charAt(0).toUpperCase() + company.slice(1)
    }
  }
  const { wentAhead, direct } = trade.trackRecord
  // Published, customer-signed records done as promised or put right (the same records its public page lists).
  const kept = (await workRecords({ recordId: trade.id, limit: 50 }).catch(() => [])).filter(r => r.outcome === 'kept' || r.outcome === 'resolved').length
  const jobs = [
    wentAhead ? `${wentAhead} job${wentAhead === 1 ? '' : 's'} went ahead` : null,
    kept ? `${kept} promise${kept === 1 ? '' : 's'} kept` : direct ? `${direct} signed off by customers` : null,
  ].filter(Boolean)
  const track = jobs.length ? jobs.join(' · ') : null
  return { name: trade.businessName, company, track, label: [`${trade.businessName}: ID and insurance checked by Hobwell`, company, track].filter(Boolean).join('. ') }
}

const xml = (value: string) => value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch] as string)
const clip = (value: string, max: number) => (value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value)

export const BADGE_SIZE = { width: 360, height: 104 }

// Text starts to the right of the check mark's disc.
const TEXT_X = 100

/** Long business names step down a size so they fit beside the check mark instead of being cut short. */
export const nameSize = (name: string) => (name.length > 26 ? 14 : name.length > 21 ? 15.5 : 17)

/** Plain SVG, so it works on any website. Fixed size, so embeds never jump about as the facts change. */
export function badgeSvg(f: BadgeFacts) {
  const { width, height } = BADGE_SIZE
  const sans = `font-family="'Figtree', 'Helvetica Neue', Arial, sans-serif"`
  const { company, track } = f
  // Heading, name, then whichever facts exist, centred as a block so two to four lines all sit evenly.
  const rows = [
    { size: 9, gap: 0, svg: (y: number) => `<circle cx="${TEXT_X + 3}" cy="${y - 3.2}" r="3" fill="#2E7D4F"/><text x="${TEXT_X + 11}" y="${y}" ${sans} font-size="9" font-weight="700" letter-spacing="1.1" fill="#2E7D4F">${xml(BADGE_HEADING)}</text>` },
    { size: 17, gap: 7, svg: (y: number) => `<text x="${TEXT_X}" y="${y}" font-family="'Bricolage Grotesque', 'Helvetica Neue', Arial, sans-serif" font-size="${nameSize(f.name)}" font-weight="800" letter-spacing="-0.2" fill="#161B24">${xml(clip(f.name, 32))}</text>` },
    ...(company ? [{ size: 11.5, gap: 5, svg: (y: number) => `<text x="${TEXT_X}" y="${y}" ${sans} font-size="11.5" fill="#161B24">${xml(clip(company, 38))}</text>` }] : []),
    ...(track ? [{ size: 11, gap: 4, svg: (y: number) => `<text x="${TEXT_X}" y="${y}" ${sans} font-size="11" fill="#4F5866">${xml(clip(track, 40))}</text>` }] : []),
  ]
  const blockHeight = rows.reduce((sum, r) => sum + r.size + r.gap, 0)
  let y = (height - blockHeight) / 2
  const lines = rows
    .map(r => {
      y += r.gap + r.size
      return r.svg(Math.round(y - r.size * 0.2))
    })
    .join('\n  ')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xml(f.label)}">
  <title>${xml(f.label)}</title>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="#FFFFFF" stroke="#DCE1E8"/>
  <circle cx="50" cy="52" r="38" fill="#F2F4F7"/>
  <svg x="22" y="24" width="56" height="56" viewBox="${CHECK_MARK_VIEWBOX}" aria-hidden="true">${CHECK_MARK_SVG}</svg>
  ${lines}
</svg>`
}

export const badgeHeaders = (type: string) => ({
  'Content-Type': type,
  // Re-read hourly at the edge, so the facts stay live without hitting Companies House on every page view.
  'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
})
