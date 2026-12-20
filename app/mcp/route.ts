import { handleRpc } from '@/lib/mcp'
import { clientIp, limited } from '@/lib/rate-limit'

// Hobwell's public MCP endpoint (Streamable HTTP, stateless, JSON responses). See lib/mcp.ts.
export const maxDuration = 60

const headers = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version',
  'X-Robots-Tag': 'noindex',
}

export async function POST(req: Request) {
  const ip = clientIp(req)
  if (await limited(`mcp:${ip}`, 120)) return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Rate limited. Please slow down.' } }, { status: 429, headers })
  const text = await req.text()
  if (text.length > 64_000) return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request too large' } }, { status: 413, headers })
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400, headers })
  }
  const messages = Array.isArray(body) ? body.slice(0, 10) : [body]
  const replies = (await Promise.all(messages.map(m => handleRpc(m as never, ip)))).filter(Boolean)
  // Only notifications: accepted, nothing to return.
  if (!replies.length) return new Response(null, { status: 202, headers })
  return Response.json(Array.isArray(body) ? replies : replies[0], { headers })
}

// No server-to-client stream: this server only answers requests. A browser visit gets a short explanation.
export function GET(req: Request) {
  if ((req.headers.get('accept') ?? '').includes('text/event-stream')) return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } })
  return Response.json(
    { name: 'Hobwell MCP server', transport: 'streamable-http', url: 'https://hobwell.co.uk/mcp', tools: ['check_company', 'check_quote_price', 'find_checked_trades', 'verify_work_receipt'], docs: 'https://hobwell.co.uk/developers' },
    { headers },
  )
}

export function DELETE() {
  return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } })
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers })
}
