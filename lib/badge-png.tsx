import { ImageResponse } from 'next/og'
import { BADGE_HEADING, BADGE_SIZE, badgeHeaders, nameSize, type BadgeFacts } from '@/lib/badge'
import { CHECK_MARK_SVG, CHECK_MARK_VIEWBOX } from '@/lib/hob-mark'

// The PNG version of the badge, for email signatures (most email apps won't show SVG images).

// The check mark from the SVG badge, as an image the PNG renderer can draw.
const CHECK_MARK_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CHECK_MARK_VIEWBOX}">${CHECK_MARK_SVG}</svg>`,
).toString('base64')}`

/** The same badge as a PNG, drawn at twice the size so it stays sharp on high-resolution screens. */
export function pngBadge(f: BadgeFacts) {
  const scale = 2
  const image = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 12 * scale, padding: `0 ${12 * scale}px`, background: '#FFF9EE', border: `${scale}px solid #EADFC6`, borderRadius: 16 * scale }}>
        <div style={{ width: 76 * scale, height: 76 * scale, borderRadius: 38 * scale, background: '#FBF1DE', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {/* biome-ignore lint/a11y/useAltText: decorative mark inside an image; the badge's text carries the meaning */}
          <img src={CHECK_MARK_DATA_URI} width={56 * scale} height={56 * scale} alt="" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 * scale }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 * scale, fontSize: 9 * scale, fontWeight: 700, letterSpacing: 1.1 * scale, color: '#2E6A56' }}>
            <div style={{ width: 6 * scale, height: 6 * scale, borderRadius: 3 * scale, background: '#D4AF37' }} />
            {BADGE_HEADING}
          </div>
          <div style={{ fontSize: nameSize(f.name) * scale, fontWeight: 800, color: '#1E4A3E' }}>{f.name.length > 32 ? `${f.name.slice(0, 31)}…` : f.name}</div>
          {f.company ? <div style={{ fontSize: 11.5 * scale, color: '#1E4A3E' }}>{f.company}</div> : null}
          {f.track ? <div style={{ fontSize: 11 * scale, color: '#3F5C53' }}>{f.track}</div> : null}
        </div>
      </div>
    ),
    { width: BADGE_SIZE.width * scale, height: BADGE_SIZE.height * scale },
  )
  return new Response(image.body, { headers: badgeHeaders('image/png') })
}
