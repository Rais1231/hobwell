import { ImageResponse } from 'next/og'
import { BADGE_HEADING, BADGE_SIZE, badgeHeaders, type BadgeFacts } from '@/lib/badge'

// The PNG version of the badge, for email signatures (most email apps won't show SVG images).

// The Hobwell mark from the SVG badge, as an image the PNG renderer can draw.
const MARK_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#FBF1DE" stroke-linecap="round" stroke-width="1.6"><path d="M7.71 3.87 6.33 4.69C4.03 6.06 2.88 6.75 2.34 7.88 1.79 9 1.98 10.32 2.36 12.96l.28 1.94c.49 3.39.73 5.08 1.91 6.09C5.72 22 7.45 22 10.89 22h2.21c3.45 0 5.17 0 6.35-1.01 1.17-1.01 1.42-2.71 1.9-6.09l.28-1.94c.38-2.64.57-3.96.03-5.08-.54-1.13-1.69-1.81-3.99-3.18L16.29 3.87C14.2 2.62 13.16 2 12 2s-2.2.62-4.29 1.87Z"/><path d="M15 18H9"/></svg>`,
).toString('base64')}`

/** The same badge as a PNG, drawn at twice the size so it stays sharp on high-resolution screens. */
export function pngBadge(f: BadgeFacts) {
  const scale = 2
  const image = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 14 * scale, padding: `0 ${14 * scale}px`, background: '#FFFEFB', border: `${scale}px solid #EADFC6`, borderRadius: 14 * scale }}>
        <div style={{ width: 48 * scale, height: 48 * scale, borderRadius: 12 * scale, background: '#1E4A3E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {/* biome-ignore lint/a11y/useAltText: decorative mark inside an image; the badge's text carries the meaning */}
          <img src={MARK_DATA_URI} width={24 * scale} height={24 * scale} alt="" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 * scale }}>
          <div style={{ fontSize: 9.5 * scale, letterSpacing: 1.2 * scale, color: '#5C6B65' }}>{BADGE_HEADING}</div>
          <div style={{ fontSize: 16 * scale, fontWeight: 600, color: '#1E4A3E' }}>{f.name.length > 30 ? `${f.name.slice(0, 29)}…` : f.name}</div>
          {f.company ? <div style={{ fontSize: 11.5 * scale, color: '#1E4A3E' }}>{f.company}</div> : null}
          {f.track ? <div style={{ fontSize: 11 * scale, color: '#5C6B65' }}>{f.track}</div> : null}
        </div>
      </div>
    ),
    { width: BADGE_SIZE.width * scale, height: BADGE_SIZE.height * scale },
  )
  return new Response(image.body, { headers: badgeHeaders('image/png') })
}
