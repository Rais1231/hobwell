import { ImageResponse } from 'next/og'

// The record QR code as a PNG, for invoicing tools (Xero, QuickBooks, Tradify) that only accept image uploads.

const SIZE = 1024

export function qrPng(svg: string, download: boolean) {
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
  const image = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFFFFF' }}>
        {/* biome-ignore lint/a11y/useAltText: the whole image is the QR code; the page offering it describes it */}
        <img src={src} width={SIZE} height={SIZE} alt="" />
      </div>
    ),
    { width: SIZE, height: SIZE },
  )
  return new Response(image.body, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400',
      'Content-Security-Policy': "default-src 'none'",
      ...(download ? { 'Content-Disposition': 'attachment; filename="hobwell-record-qr.png"' } : {}),
    },
  })
}
