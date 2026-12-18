import { and, asc, eq, inArray } from 'drizzle-orm'
import { getUserId } from '@/lib/auth'
import { CREDENTIALS, type CredentialType } from '@/lib/credentials'
import { db } from '@/lib/db'
import { briefMatch, jobBrief, tradeAccount, tradeCredential, user } from '@/lib/db/schema'
import { siteOrigin } from '@/lib/check/public-report'
import { isStaff, retryUnmatched } from '@/lib/matching'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function staff(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return { error: json({ error: 'signed-out' }, 401) }
  if (!(await isStaff(userId))) return { error: json({ error: 'forbidden' }, 403) }
  return { userId }
}

async function queue() {
  const pending = await db
    .select({ credential: tradeCredential, businessName: tradeAccount.businessName, trade: tradeAccount.trade, name: user.name, email: user.email })
    .from(tradeCredential)
    .innerJoin(tradeAccount, eq(tradeAccount.userId, tradeCredential.userId))
    .innerJoin(user, eq(user.id, tradeCredential.userId))
    .where(eq(tradeCredential.status, 'pending'))
    .orderBy(asc(tradeCredential.updatedAt))
    .limit(100)
  const flagged = await db
    .select({ id: briefMatch.id, businessName: tradeAccount.businessName, ref: jobBrief.ref, message: briefMatch.quoteMessage, quotedAt: briefMatch.quotedAt })
    .from(briefMatch)
    .innerJoin(tradeAccount, eq(tradeAccount.userId, briefMatch.tradeUserId))
    .innerJoin(jobBrief, eq(jobBrief.id, briefMatch.briefId))
    .where(and(eq(briefMatch.quoteFlagged, true), inArray(briefMatch.status, ['quoted', 'chosen', 'lost'])))
    .limit(50)
  const unmatched = await db.select({ ref: jobBrief.ref, service: jobBrief.service, outward: jobBrief.outward, createdAt: jobBrief.createdAt }).from(jobBrief).where(eq(jobBrief.status, 'unmatched')).limit(50)
  return {
    pending: pending.map(({ credential: c, ...who }) => ({
      id: c.id,
      type: c.type,
      label: CREDENTIALS[c.type as CredentialType]?.label ?? c.type,
      register: CREDENTIALS[c.type as CredentialType]?.register ?? null,
      scheme: c.scheme,
      reference: c.reference,
      expiresOn: c.expiresOn,
      submittedAt: c.updatedAt.toISOString(),
      ...who,
    })),
    flagged: flagged.map(f => ({ ...f, quotedAt: f.quotedAt?.toISOString() ?? null })),
    unmatched: unmatched.map(u => ({ ...u, createdAt: u.createdAt.toISOString() })),
  }
}

export async function GET(req: Request) {
  const who = await staff(req)
  if ('error' in who) return who.error
  return json(await queue())
}

/** Records the team's check of one credential against the official register. */
export async function POST(req: Request) {
  const who = await staff(req)
  if ('error' in who) return who.error
  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}
  if (!Number.isInteger(body.id) || (body.decision !== 'verify' && body.decision !== 'reject')) return json({ error: 'bad-request' }, 400)
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 300) : ''
  if (body.decision === 'reject' && note.length < 3) return json({ error: 'note-required' }, 400)

  const [updated] = await db
    .update(tradeCredential)
    .set({ status: body.decision === 'verify' ? 'verified' : 'rejected', note: note || null, checkedAt: new Date(), checkedBy: who.userId, updatedAt: new Date() })
    .where(and(eq(tradeCredential.id, body.id as number), eq(tradeCredential.status, 'pending')))
    .returning()
  if (!updated) return json({ error: 'not-pending' }, 409)
  if (updated.status === 'verified') {
    const origin = siteOrigin(req)
    await retryUnmatched(path => `${origin}${path}`)
  }
  return json(await queue())
}
