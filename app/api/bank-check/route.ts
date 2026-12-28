import { after } from 'next/server'
import { checkBank, normaliseBank } from '@/lib/bank-check'
import { noteBankAttempt } from '@/lib/bank-nudges'
import { siteOrigin } from '@/lib/check/public-report'
import { issueDepositCheck } from '@/lib/deposit-check'
import { isPublicId } from '@/lib/open-standard'
import { clientIp, limited } from '@/lib/rate-limit'

// "Check bank details before you pay" on a business's public record (lib/bank-check.ts). Answers only match / no
// match. Tight limits per person, per business and overall, so account numbers can't be found by guessing.
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  const id = typeof body.id === 'string' ? body.id : ''
  if (!isPublicId(id)) return json({ error: 'bad-request' }, 400)
  const ip = clientIp(req)
  if ((await limited(`bank-check:${ip}`, 10, 3600)) || (await limited(`bank-check-record:${id}`, 40, 86_400)) || (await limited('bank-check:all', 2000, 86_400)))
    return json({ error: 'rate-limited' }, 429)
  const { result } = await checkBank(id, { sortCode: body.sortCode, account: body.account })
  if (result === 'bad-details') return json({ error: 'bad-details' }, 400)
  if (result === 'match') {
    const bank = normaliseBank({ sortCode: body.sortCode, account: body.account })
    const receipt = bank ? await issueDepositCheck(id, bank.sortCode, bank.account).catch(() => null) : null
    return json({ result, receipt })
  }
  if (result === 'not-checked') {
    const origin = siteOrigin(req)
    after(() => noteBankAttempt(id, path => `${origin}${path}`).catch(error => console.warn('[bank-check] reminder failed:', error instanceof Error ? error.message : error)))
  }
  return json({ result })
}
