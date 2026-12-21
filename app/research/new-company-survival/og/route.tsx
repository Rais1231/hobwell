import { ImageResponse } from 'next/og'
import { oneIn, pct, survivalReport } from '@/lib/research/survival'

// The report's share and Discover image: the headline figure and a bar per town, drawn from the live figures.
export const maxDuration = 120
const SIZE = { width: 1200, height: 630 }

export async function GET() {
  const r = await survivalReport().catch(() => null)
  const towns = r ? [...r.towns].filter(t => t.formed > 0).sort((a, b) => pct(b.closedWithin2, b.formed) - pct(a.closedWithin2, a.formed)).slice(0, 9) : []
  const max = Math.max(...towns.map(t => pct(t.closedWithin2, t.formed)), 1)
  const ratio = r ? oneIn(r.totals.closedWithin2, r.totals.formed) : null
  const image = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#FAF9F6', padding: '44px 60px', color: '#263E34' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 34, letterSpacing: -1 }}>hobwell.</div>
          <div style={{ fontSize: 22, color: '#5E6A5B' }}>Research · Companies House data</div>
        </div>
        <div style={{ display: 'flex', gap: 48, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', width: 440, gap: 10 }}>
            <div style={{ fontSize: 88, letterSpacing: -3, lineHeight: 1, color: '#244B3D' }}>{ratio ?? 'New firms'}</div>
            <div style={{ fontSize: 34, lineHeight: 1.2, letterSpacing: -0.5 }}>new building companies closed within two years</div>
            {r ? <div style={{ fontSize: 22, color: '#5E6A5B' }}>{`${r.totals.closedWithin2.toLocaleString('en-GB')} of ${r.totals.formed.toLocaleString('en-GB')} formed since 2023, ${r.towns.length} towns`}</div> : null}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 9 }}>
            {towns.map(t => {
              const rate = pct(t.closedWithin2, t.formed)
              return (
                <div key={t.slug} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 170, fontSize: 21, color: '#263E34', display: 'flex' }}>{t.name}</div>
                  <div style={{ display: 'flex', flex: 1, height: 22, background: '#F0F3E9', borderRadius: 11 }}>
                    <div style={{ width: `${Math.max(3, Math.round((rate / max) * 100))}%`, height: 22, background: '#929E73', borderRadius: 11 }} />
                  </div>
                  <div style={{ width: 70, fontSize: 21, display: 'flex', justifyContent: 'flex-end' }}>{`${Math.round(rate)}%`}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div style={{ fontSize: 22, color: '#5E6A5B' }}>Check a company before you pay a deposit: hobwell.co.uk/check</div>
      </div>
    ),
    SIZE,
  )
  image.headers.set('Cache-Control', r ? 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' : 'no-store')
  return image
}
