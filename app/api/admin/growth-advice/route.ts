import { getUserId } from '@/lib/auth'
import { growthAdvice } from '@/lib/growth-advisor'
import { isStaff } from '@/lib/matching'
import { limited } from '@/lib/rate-limit'

// Staff only: run the weekly growth advisor now (lib/growth-advisor.ts) and see the data it used.
export const maxDuration = 120

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  // Each run is a paid AI call.
  if (await limited(`growth-advice:${userId}`, 5, 3_600)) return json({ error: 'rate-limited' }, 429)
  try {
    return json(await growthAdvice())
  } catch (error) {
    console.warn('[growth-advice] failed:', error instanceof Error ? error.message : error)
    return json({ error: 'failed' }, 502)
  }
}
