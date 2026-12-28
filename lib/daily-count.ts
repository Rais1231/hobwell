import 'server-only'
import { gte, like, sql, and } from 'drizzle-orm'
import { db } from '@/lib/db'
import { dailyCount } from '@/lib/db/schema'

// Daily counts for things worth watching week to week (WhatsApp quote checks, trades asking for enquiries). Counts
// only: never what someone sent, their number or their email. A failed count never affects what the visitor sees.

export async function countDaily(name: string) {
  if (!/^[a-z]+:[a-z0-9-]{1,40}$/i.test(name)) return
  try {
    await db
      .insert(dailyCount)
      .values({ day: new Date().toISOString().slice(0, 10), name, count: 1 })
      .onConflictDoUpdate({ target: [dailyCount.day, dailyCount.name], set: { count: sql`${dailyCount.count} + 1` } })
  } catch (error) {
    console.warn('[daily-count] not counted:', error instanceof Error ? error.message : error)
  }
}

/** Totals per name for one prefix ("whatsapp:") over the last `days` days, largest first. */
export async function dailyTotals(prefix: string, days = 30) {
  const from = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10)
  const rows = await db.select().from(dailyCount).where(and(gte(dailyCount.day, from), like(dailyCount.name, `${prefix}%`)))
  const totals = new Map<string, number>()
  for (const r of rows) totals.set(r.name.slice(prefix.length), (totals.get(r.name.slice(prefix.length)) ?? 0) + r.count)
  return [...totals].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
}
