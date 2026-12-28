import 'server-only'
import { and, gte, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { planningApproval } from '@/lib/db/schema'
import { salesFor } from '@/lib/land-registry'

// Leaflets through doors in the postcode districts where homeowners are about to hire: the most home-project
// planning approvals lately (lib/planning.ts). Areas only: planning_approval holds no addresses and no names, and the
// leaflets are unaddressed, so no one's personal data is used to reach them.

export const DISTRICT = /^[A-Z]{1,2}\d[A-Z\d]?$/

/** The districts with the most approvals in the last `days` days, with the kinds of project. */
export async function leafletTargets(days = 90) {
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)
  const rows = await db
    .select({ district: planningApproval.district, kinds: planningApproval.kinds })
    .from(planningApproval)
    .where(and(gte(planningApproval.decided, since), sql`${planningApproval.district} <> ''`))
  const byDistrict = new Map<string, { count: number; kinds: Map<string, number> }>()
  for (const r of rows) {
    const d = byDistrict.get(r.district) ?? { count: 0, kinds: new Map() }
    d.count++
    for (const k of r.kinds) d.kinds.set(k, (d.kinds.get(k) ?? 0) + 1)
    byDistrict.set(r.district, d)
  }
  const areas = [...byDistrict]
    .map(([district, d]) => ({ district, count: d.count, kinds: [...d.kinds].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([kind, count]) => ({ kind, count })) }))
    .sort((a, b) => b.count - a.count || a.district.localeCompare(b.district))
    .slice(0, 20)
  // Homes sold there lately (lib/land-registry.ts): street totals for where to start a round.
  const sales = await salesFor(areas.map(a => a.district))
  return { days, areas: areas.map(a => ({ ...a, sold: sales.get(a.district)?.sold ?? null, streets: sales.get(a.district)?.streets.slice(0, 3) ?? [] })) }
}

/** The districts the planner shows, for the nightly sales refresh. */
export async function leafletDistricts() {
  return (await leafletTargetsNoSales()).map(a => a.district)
}

async function leafletTargetsNoSales(days = 90) {
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)
  const rows = await db
    .select({ district: planningApproval.district, n: sql<number>`count(*)::int` })
    .from(planningApproval)
    .where(and(gte(planningApproval.decided, since), sql`${planningApproval.district} <> ''`))
    .groupBy(planningApproval.district)
    .orderBy(sql`count(*) desc`)
    .limit(20)
  return rows
}
