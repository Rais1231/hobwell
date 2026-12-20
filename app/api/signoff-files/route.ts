import { get } from '@vercel/blob'
import { getUserId } from '@/lib/auth'
import { openableReceipt } from '@/lib/signoff-files'

// Streams one materials receipt to the business that added it, or to the customer with their private link token.
export async function GET(request: Request) {
  const url = new URL(request.url)
  const token = (url.searchParams.get('t') ?? '').slice(0, 64) || null
  const userId = await getUserId(request).catch(() => null)
  const file = await openableReceipt(Number(url.searchParams.get('id')), { userId, token }).catch(() => null)
  const noStore = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' }
  if (!file) return new Response('Not found', { status: 404, headers: noStore })
  try {
    const result = await get(file.pathname, { access: 'private' })
    if (!result || result.statusCode !== 200) return new Response('Not found', { status: 404, headers: noStore })
    const inline = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(result.blob.contentType)
    return new Response(result.stream, {
      headers: {
        ...noStore,
        'Content-Type': result.blob.contentType,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${file.name.replace(/"/g, '')}"`,
        'X-Robots-Tag': 'noindex',
      },
    })
  } catch (error) {
    console.error('[receipts] could not serve file:', error instanceof Error ? error.message : error)
    return new Response('Could not load this file.', { status: 500, headers: noStore })
  }
}
