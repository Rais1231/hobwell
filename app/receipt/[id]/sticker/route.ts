import { stickerPage } from '@/lib/pages/receipt'
import { receiptView } from '@/lib/receipts'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await receiptView(id).catch(() => null)
  if (!view) return new Response('No signed receipt here.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } })
  return new Response(await stickerPage(view), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, max-age=300', 'X-Robots-Tag': 'noindex' } })
}
