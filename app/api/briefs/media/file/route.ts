import { get } from '@vercel/blob'
import { getUserId } from '@/lib/auth'
import { canView } from '@/lib/job-media'

// Streams one private photo or video to the brief's customer or a professional matched to it. Checked on every
// request, including conditional ones.
export async function GET(request: Request) {
  const userId = await getUserId(request)
  if (!userId) return new Response('Sign in to see this.', { status: 401, headers: { 'Cache-Control': 'private, no-store' } })
  const pathname = new URL(request.url).searchParams.get('pathname') ?? ''
  if (!(await canView(userId, pathname))) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'private, no-store' } })

  try {
    const result = await get(pathname, { access: 'private', ifNoneMatch: request.headers.get('if-none-match') ?? undefined })
    if (!result) return new Response('Not found', { status: 404 })
    if (result.statusCode === 304) return new Response(null, { status: 304, headers: { ETag: result.blob.etag, 'Cache-Control': 'private, no-cache' } })
    return new Response(result.stream, {
      headers: {
        'Content-Type': result.blob.contentType,
        'X-Content-Type-Options': 'nosniff',
        'Content-Disposition': 'inline',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        ETag: result.blob.etag,
        'Cache-Control': 'private, no-cache',
        'X-Robots-Tag': 'noindex',
      },
    })
  } catch (error) {
    console.error('[media] could not serve file:', error instanceof Error ? error.message : error)
    return new Response('Could not load this file.', { status: 500 })
  }
}
