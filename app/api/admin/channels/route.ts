import { getUserId } from '@/lib/auth'
import { dailyTotals } from '@/lib/daily-count'
import { letterScanSummary } from '@/lib/letter-scans'
import { insuranceDemand } from '@/lib/insurance-interest'
import { isStaff } from '@/lib/matching'

// Staff only: the last 30 days of WhatsApp quote checks, trades asking for enquiries by letter hook, and letter
// scans by hook (lib/daily-count.ts, lib/letter-scans.ts).
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  const [whatsapp, enquiries, letters, leaflets, deposit, insurance, bankChecks, photoBriefs] = await Promise.all([dailyTotals('whatsapp:'), dailyTotals('enquiries:'), letterScanSummary(), dailyTotals('leaflet:'), dailyTotals('deposit:'), insuranceDemand(), dailyTotals('bankcheck:'), dailyTotals('photobrief:')])
  return json({ whatsapp, enquiries, lettersByHook: letters.byHook, leaflets, deposit, insurance, bankChecks, photoBriefs })
}
