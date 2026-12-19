// Older links: work records moved to /lock/<id>. Keeps the customer's ?t= token.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const url = new URL(req.url)
  return new Response(null, { status: 308, headers: { Location: `/lock/${encodeURIComponent(id)}${url.search}`, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })
}
