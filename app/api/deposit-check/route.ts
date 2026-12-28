import { verifyDepositCheck } from '@/lib/deposit-check'
import { clientIp, limited } from '@/lib/rate-limit'

// POST { receipt } → whether a deposit check receipt (lib/deposit-check.ts) is genuine, and what it says.
export async function POST(req: Request) {
  if (await limited(`deposit-verify:${clientIp(req)}`, 60)) return Response.json({ error: 'rate-limited' }, { status: 429 })
  const body = (await req.json().catch(() => null)) as { receipt?: unknown } | null
  const r = verifyDepositCheck(body?.receipt)
  return Response.json(r.valid ? { valid: true, receipt: r.credential } : { valid: false, reason: r.reason }, { headers: { 'Cache-Control': 'no-store' } })
}
