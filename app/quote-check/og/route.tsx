import { ImageResponse } from 'next/og'
import { checkFromParams } from '@/lib/quote-check'

// The shareable verdict card: job, price, typical UK range, the homeowner's district and, if they added the
// company number, the company's verified status. Never the business's name or number.
const SIZE = { width: 1200, height: 630 }
const TONE = {
  fair: { bg: '#244B3D', fg: '#EEF1DF' },
  good: { bg: '#244B3D', fg: '#EEF1DF' },
  high: { bg: '#7A2E22', fg: '#FFFFFF' },
  low: { bg: '#FAF0DF', fg: '#5C4A2E' },
} as const
const money = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`

export async function GET(req: Request) {
  const c = await checkFromParams(new URL(req.url).searchParams)
  const tone = TONE[c?.tone ?? 'fair']
  const image = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#FAF9F6', padding: '48px 60px', color: '#263E34' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 36, letterSpacing: -1 }}>hobwell.</div>
          <div style={{ fontSize: 24, color: '#465245' }}>{c?.area ? `UK price & risk check · ${c.area}` : 'UK price & risk check'}</div>
        </div>
        {c ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, background: tone.bg, color: tone.fg, borderRadius: 28, padding: '36px 44px' }}>
            <div style={{ fontSize: 26, opacity: 0.85 }}>{`Job: ${c.job.name}`}</div>
            <div style={{ fontSize: 66, letterSpacing: -2, lineHeight: 1.05 }}>{c.headline}</div>
            <div style={{ fontSize: 28 }}>{`Typical UK range ${money(c.low)}–${money(c.high)}${c.gap ? ` · ${c.gap.replace(' of the typical UK range', '')}` : ''}`}</div>
            {c.company ? <div style={{ fontSize: 24, opacity: 0.9 }}>{`Company: ${c.company.label}`}</div> : null}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontSize: 80, letterSpacing: -2, lineHeight: 1.05 }}>Is this quote fair?</div>
            <div style={{ fontSize: 32, color: '#465245' }}>Compare any quote with typical UK prices. Free.</div>
          </div>
        )}
        <div style={{ fontSize: 24, color: '#465245' }}>Check your quote free at hobwell.co.uk/quote-check</div>
      </div>
    ),
    SIZE,
  )
  return new Response(image.body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400, s-maxage=604800, immutable' } })
}
