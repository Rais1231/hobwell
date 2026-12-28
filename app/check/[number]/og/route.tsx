import { ImageResponse } from 'next/og'
import { normaliseNumber } from '@/lib/check/companies-house'
import { niceName } from '@/lib/check/public-report'
import { buildReport } from '@/lib/check/report'
import { clientIp, limited } from '@/lib/rate-limit'
import { BAND, type Band } from '@/lib/check/signals'

const SIZE = { width: 1200, height: 630 }
const TONE: Record<Band, { bg: string; fg: string }> = {
  clear: { bg: '#244B3D', fg: '#FFFFFF' },
  ask: { bg: '#FAF0DF', fg: '#5C4A2E' },
  new: { bg: '#F0F3E9', fg: '#263E34' },
  serious: { bg: '#7A2E22', fg: '#FFFFFF' },
}

export async function GET(req: Request, { params }: { params: Promise<{ number: string }> }) {
  // Next.js has already decoded the segment; decoding again would throw on inputs like "%".
  const number = normaliseNumber((await params).number.slice(0, 20))
  // Each new company costs several Companies House requests, so past the limit the generic image is served instead.
  const overLimit = number ? await limited(`og:${clientIp(req)}`, 60) : false
  const result = number && !overLimit ? await buildReport(number) : null
  const report = result && result.ok ? result.report : null
  const name = report ? niceName(report.profile.company_name) : 'Check a business before you pay'
  const band = report?.band
  const tone = band ? TONE[band] : TONE.clear
  // The plain facts beside the badge: how long it has traded (in months while under a year, so a new company never
  // looks established) and, when it is, that it's active on the register.
  const created = report?.profile.date_of_creation ? new Date(report.profile.date_of_creation) : null
  const months = created ? Math.max(0, Math.floor((Date.now() - created.getTime()) / (30.44 * 86_400_000))) : null
  const age = months === null ? null : months < 12 ? `Set up ${months <= 1 ? 'in the last month' : `${months} months ago`}` : `Trading ${Math.floor(months / 12)} year${months < 24 ? '' : 's'}`
  const facts = [age, report?.profile.company_status === 'active' ? 'Active on Companies House' : null].filter(Boolean).join(' · ')
  // The one thing worth knowing before paying, so a card shared into a group chat says why, not just a badge.
  const top = band && band !== 'clear' ? (report?.signals.find(s => s.severity === 'serious') ?? report?.signals.find(s => s.severity === 'ask')) : null
  const warning = top ? (top.title.length > 64 ? `${top.title.slice(0, 63).trimEnd()}…` : top.title) : null

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#FAF9F6', padding: '64px 72px', color: '#263E34' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', fontSize: 40, letterSpacing: -1 }}>
            hobwell<span style={{ color: '#929E73' }}>.</span>
          </div>
          <div style={{ display: 'flex', fontSize: 22, color: '#4E5B4C', letterSpacing: 3, textTransform: 'uppercase' }}>Company check</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {number && <div style={{ display: 'flex', fontSize: 26, color: '#4E5B4C', marginBottom: 16 }}>{`Company ${number}`}</div>}
          <div style={{ display: 'flex', fontSize: name.length > 34 ? 62 : 76, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1050 }}>{name}</div>
          {band && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginTop: 32 }}>
              <div style={{ display: 'flex', background: tone.bg, color: tone.fg, fontSize: 34, padding: '16px 30px', borderRadius: 999, whiteSpace: 'nowrap' }}>{BAND[band].label}</div>
              {facts && <div style={{ display: 'flex', marginTop: 18, fontSize: 28, color: '#4E5B4C' }}>{facts}</div>}
              {warning && <div style={{ display: 'flex', marginTop: 12, fontSize: 30, color: '#7A2E22' }}>{`Before you pay: ${warning}`}</div>}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #DDE2D5', paddingTop: 24, fontSize: 24, color: '#4E5B4C' }}>
          <span>Read from Companies House. Free, no sign-up.</span>
          <span>hobwell.co.uk</span>
        </div>
      </div>
    ),
    { ...SIZE, headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } },
  )
}
