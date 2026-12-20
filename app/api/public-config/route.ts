// Public, non-secret settings the static pages need at runtime. A Meta Pixel ID is visible in every page that loads
// the pixel, so it isn't a secret; it's served from here because the static HTML can't read environment variables.
// With META_PIXEL_ID unset, the site shows no cookie banner and loads nothing from Meta.
export function GET() {
  const id = (process.env.META_PIXEL_ID ?? '').trim()
  return Response.json(
    { metaPixelId: /^\d{8,20}$/.test(id) ? id : null },
    { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' } },
  )
}
