import { ImageResponse } from 'next/og'
import { checkFromParams } from '@/lib/quote-check'

// The share card for a quote check: the job, the price and the typical UK range. Never names who quoted.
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
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#FAF9F6', padding: '56px 64px', color: '#263E34' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 36, letterSpacing: -1 }}>hobwell.</div>
          <div style={{ fontSize: 24, color: '#5E6A5B' }}>Quote check</div>
        </div>
        {c ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, background: tone.bg, color: tone.fg, borderRadius: 28, padding: '44px 48px' }}>
            <div style={{ fontSize: 26, opacity: 0.85 }}>{c.job.name}</div>
            <div style={{ fontSize: 72, letterSpacing: -2, lineHeight: 1.05 }}>{c.headline}</div>
            <div style={{ fontSize: 30 }}>{`Typical UK range ${money(c.low)}–${money(c.high)}${c.gap ? ` · ${c.gap.replace(' of the typical UK range', '')}` : ''}`}</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontSize: 80, letterSpacing: -2, lineHeight: 1.05 }}>Is this quote fair?</div>
            <div style={{ fontSize: 32, color: '#5E6A5B' }}>Compare any quote with typical UK prices. Free.</div>
          </div>
        )}
        <div style={{ fontSize: 24, color: '#5E6A5B' }}>Check your own quote free at hobwell.co.uk/quote-check</div>
      </div>
    ),
    SIZE,
  )
  return new Response(image.body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400, s-maxage=604800, immutable' } })
}
