import 'server-only'
import { getProfile } from '@/lib/check/companies-house'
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

// The Hobwell mark, drawn in the badge's green tile.
const MARK =
  '<g transform="translate(26 40)" fill="none" stroke="#FBF1DE" stroke-linecap="round" stroke-width="1.6"><path d="M7.71 3.87 6.33 4.69C4.03 6.06 2.88 6.75 2.34 7.88 1.79 9 1.98 10.32 2.36 12.96l.28 1.94c.49 3.39.73 5.08 1.91 6.09C5.72 22 7.45 22 10.89 22h2.21c3.45 0 5.17 0 6.35-1.01 1.17-1.01 1.42-2.71 1.9-6.09l.28-1.94c.38-2.64.57-3.96.03-5.08-.54-1.13-1.69-1.81-3.99-3.18L16.29 3.87C14.2 2.62 13.16 2 12 2s-2.2.62-4.29 1.87Z"/><path d="M15 18H9"/></g>'

/** Plain SVG, so it works on any website. Fixed size, so embeds never jump about as the facts change. */
export function badgeSvg(f: BadgeFacts) {
  const { width, height } = BADGE_SIZE
  const sans = `font-family="'DM Sans', 'Helvetica Neue', Arial, sans-serif"`
  const { company, track } = f
  // Heading, name, then whichever facts exist, centred as a block so two to four lines all sit evenly.
  const rows = [
    { size: 9.5, gap: 0, svg: (y: number) => `<text x="76" y="${y}" ${sans} font-size="9.5" letter-spacing="1.2" fill="#5C6B65">${BADGE_HEADING}</text>` },
    { size: 16, gap: 6, svg: (y: number) => `<text x="76" y="${y}" font-family="'Manrope', 'Helvetica Neue', Arial, sans-serif" font-size="16" font-weight="600" fill="#1E4A3E">${xml(clip(f.name, 30))}</text>` },
    ...(company ? [{ size: 11.5, gap: 5, svg: (y: number) => `<text x="76" y="${y}" ${sans} font-size="11.5" fill="#1E4A3E">${xml(clip(company, 44))}</text>` }] : []),
    ...(track ? [{ size: 11, gap: 4, svg: (y: number) => `<text x="76" y="${y}" ${sans} font-size="11" fill="#5C6B65">${xml(clip(track, 46))}</text>` }] : []),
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
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="14" fill="#FFFEFB" stroke="#EADFC6"/>
  <rect x="14" y="28" width="48" height="48" rx="12" fill="#1E4A3E"/>
  ${MARK}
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
