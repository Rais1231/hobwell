import { mcpTools, runTool } from '@/lib/mcp'
import { clientIp, limited } from '@/lib/rate-limit'

// The MCP tools (lib/mcp.ts) as plain GET endpoints, described by /openapi.json, for platforms that call OpenAPI
// actions (custom GPTs and similar). Same tools, limits and answers as /mcp; read-only, no key.
export const maxDuration = 60

const headers = { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'X-Robots-Tag': 'noindex' }
const NUMBERS = new Set(['price'])
const BOOLEANS = new Set(['london', 'urgent'])

export async function GET(req: Request, { params }: { params: Promise<{ tool: string }> }) {
  const name = (await params).tool.replace(/-/g, '_')
  const tool = mcpTools.find(t => t.name === name)
  if (!tool) return Response.json({ error: 'unknown-tool', tools: mcpTools.map(t => t.name.replace(/_/g, '-')) }, { status: 404, headers })
  const ip = clientIp(req)
  if (await limited(`mcp:${ip}`, 120)) return Response.json({ error: 'rate-limited' }, { status: 429, headers })
  const query = new URL(req.url).searchParams
  const allowed = Object.keys(tool.inputSchema.properties)
  const args: Record<string, unknown> = {}
  for (const key of allowed) {
    const value = query.get(key)
    if (value === null) continue
    args[key] = NUMBERS.has(key) ? Number(value) : BOOLEANS.has(key) ? value === 'true' || value === '1' : value.slice(0, 2000)
  }
  const result = await runTool(name, args, ip).catch(() => null)
  if (!result) return Response.json({ error: 'failed', message: 'Something went wrong. Please try again shortly.' }, { status: 500, headers })
  const message = result.content.map(c => c.text).join('\n').split('\n\n')[0]
  return Response.json(result.isError ? { error: 'not-possible', message } : { message, ...result.structuredContent }, { status: result.isError ? 400 : 200, headers })
}
