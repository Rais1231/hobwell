import 'server-only'
import { desc, gte, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { mcpUsage } from '@/lib/db/schema'

// Daily counts for the MCP server: which tools are called and which AI apps connect. Never the arguments, the
// caller's IP or anything else about the request. A failed count never affects the reply.

const today = () => new Date().toISOString().slice(0, 10)

/** Adds one to today's count for "tool:<name>" or "client:<app>". Never throws. */
export async function countMcp(name: string) {
  if (!/^(tool|client):[a-z0-9._ -]{1,48}$/.test(name)) return
  try {
    await db
      .insert(mcpUsage)
      .values({ day: today(), name, calls: 1 })
      .onConflictDoUpdate({ target: [mcpUsage.day, mcpUsage.name], set: { calls: sql`${mcpUsage.calls} + 1` } })
  } catch (error) {
    console.warn('[mcp-usage] count failed:', error instanceof Error ? error.message : error)
  }
}

/** The name an AI app sends when it connects ("Claude", "cursor-vscode"), tidied for counting. */
export function clientName(raw: unknown) {
  const name = typeof raw === 'string' ? raw.toLowerCase().replace(/[^a-z0-9._ -]/g, '').trim().slice(0, 48) : ''
  return name || 'unknown'
}

/** The last `days` days: totals per tool and per app, and calls per day, for /admin. */
export async function mcpUsageSummary(days = 30) {
  const from = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10)
  const rows = await db.select().from(mcpUsage).where(gte(mcpUsage.day, from)).orderBy(desc(mcpUsage.day))
  const totals = (prefix: string) => {
    const map = new Map<string, number>()
    for (const r of rows) if (r.name.startsWith(prefix)) map.set(r.name.slice(prefix.length), (map.get(r.name.slice(prefix.length)) ?? 0) + r.calls)
    return [...map].map(([name, calls]) => ({ name, calls })).sort((a, b) => b.calls - a.calls)
  }
  const perDay = new Map<string, number>()
  for (const r of rows) if (r.name.startsWith('tool:')) perDay.set(r.day, (perDay.get(r.day) ?? 0) + r.calls)
  return { days, tools: totals('tool:'), clients: totals('client:'), perDay: [...perDay].map(([day, calls]) => ({ day, calls })) }
}
