import { getUserId } from '@/lib/auth'
import { mostChecked } from '@/lib/check/demand'
import { db } from '@/lib/db'
import { companyPost } from '@/lib/db/schema'
import { sql } from 'drizzle-orm'
import { dailyTotals } from '@/lib/daily-count'
import { letterScanSummary } from '@/lib/letter-scans'
import { insuranceDemand } from '@/lib/insurance-interest'
import { isStaff } from '@/lib/matching'
import { mcpUsageSummary } from '@/lib/mcp-usage'
import { weekOnWeek } from '@/lib/search-console'

// Staff only: the last 30 days of WhatsApp quote checks, trades asking for enquiries by letter hook, and letter
// scans by hook (lib/daily-count.ts, lib/letter-scans.ts).
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  const [whatsapp, enquiries, letters, leaflets, deposit, insurance, bankChecks, photoBriefs, checked, search, mcp, postcards] = await Promise.all([dailyTotals('whatsapp:'), dailyTotals('enquiries:'), letterScanSummary(), dailyTotals('leaflet:'), dailyTotals('deposit:'), insuranceDemand(), dailyTotals('bankcheck:'), dailyTotals('photobrief:'), mostChecked(15), weekOnWeek().catch(() => null), mcpUsageSummary(7).catch(() => null), db.select({ printed: sql<number>`count(${companyPost.printedAt})::int`, scans: sql<number>`coalesce(sum(${companyPost.scans}), 0)::int` }).from(companyPost).then(r => r[0]).catch(() => null)])
  return json({ whatsapp, enquiries, lettersByHook: letters.byHook, leaflets, deposit, insurance, bankChecks, photoBriefs, mostChecked: checked, search, mcpToolCalls7d: mcp ? mcp.tools.reduce((n, t) => n + t.calls, 0) : null, postcards })
}
