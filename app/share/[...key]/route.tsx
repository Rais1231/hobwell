import { ImageResponse } from 'next/og'
import { shareCard } from '@/lib/share-cards'

// A page's link-preview card (WhatsApp, Facebook, LinkedIn, X), in the same style as /quote-check/og.
const SIZE = { width: 1200, height: 630 }

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.slice(0, 4).map(part => decodeURIComponent(part).slice(0, 80))
  const card = await shareCard(key).catch(() => null)
  if (!card) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } })
  const titleSize = card.title.length > 48 ? 62 : card.title.length > 32 ? 72 : 84
  const image = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#FFF9EE', padding: '48px 60px', color: '#1E4A3E' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 36, letterSpacing: -1 }}>hobwell.</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 24, color: '#3F5C53' }}>
            <div style={{ width: 40, height: 2, background: '#E9A23B' }} />
            {card.kicker}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ fontSize: titleSize, letterSpacing: -2, lineHeight: 1.05, maxWidth: 1040 }}>{card.title}</div>
          {card.sub ? <div style={{ fontSize: 32, lineHeight: 1.35, color: '#3F5C53', maxWidth: 980 }}>{card.sub}</div> : null}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '2px solid #EADFC6', paddingTop: 22 }}>
          <div style={{ fontSize: 24, color: '#3F5C53' }}>{card.footer}</div>
          <div style={{ display: 'flex', fontSize: 22, color: '#FFFFFF', background: '#1E4A3E', borderRadius: 999, padding: '10px 22px' }}>ID and insurance checked</div>
        </div>
      </div>
    ),
    SIZE,
  )
  return new Response(image.body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800' } })
}
