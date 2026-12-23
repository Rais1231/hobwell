import { getUserId } from '@/lib/auth'
import { letterScanSummary } from '@/lib/letter-scans'
import { isStaff } from '@/lib/matching'

// Staff only: which letters to new trade companies have been scanned. Match codes to companies in the tracking sheet.
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  return json(await letterScanSummary())
}
