import { and, desc, eq } from 'drizzle-orm'
import { getUserId } from '@/lib/auth'
import { normaliseNumber } from '@/lib/check/companies-house'
import { buildReport } from '@/lib/check/report'
import { limited } from '@/lib/rate-limit'
import { BAND } from '@/lib/check/signals'
import { db } from '@/lib/db'
import { savedCompany } from '@/lib/db/schema'

const MAX_SAVED = 200
const noStore = { 'Cache-Control': 'private, no-store' }
const unauthorised = () => Response.json({ error: 'signed-out' }, { status: 401, headers: noStore })

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return unauthorised()

  const items = await db
    .select({ number: savedCompany.number, name: savedCompany.name, verdict: savedCompany.verdict, savedAt: savedCompany.createdAt })
    .from(savedCompany)
    .where(eq(savedCompany.userId, userId))
    .orderBy(desc(savedCompany.createdAt))
    .limit(MAX_SAVED)
  return Response.json({ items }, { headers: noStore })
}

async function readNumber(req: Request) {
  const fromQuery = new URL(req.url).searchParams.get('n')
  if (fromQuery) return normaliseNumber(fromQuery.slice(0, 12))
  try {
    const body = (await req.json()) as unknown
    const raw = body && typeof body === 'object' && 'number' in body ? (body as { number: unknown }).number : null
    return typeof raw === 'string' ? normaliseNumber(raw.slice(0, 12)) : null
  } catch {
    return null
  }
}

export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return unauthorised()
  if (await limited(`save:${userId}`, 60)) return Response.json({ error: 'rate-limited' }, { status: 429, headers: noStore })

  const number = await readNumber(req)
  if (!number) return Response.json({ error: 'bad-number' }, { status: 400, headers: noStore })

  const existing = await db.select({ id: savedCompany.id }).from(savedCompany).where(eq(savedCompany.userId, userId)).limit(MAX_SAVED + 1)
  const already = await db.select({ id: savedCompany.id }).from(savedCompany).where(and(eq(savedCompany.userId, userId), eq(savedCompany.number, number))).limit(1)
  if (!already.length && existing.length >= MAX_SAVED) return Response.json({ error: 'too-many' }, { status: 409, headers: noStore })

  // Name and verdict come from the official record, never from the request.
  const result = await buildReport(number)
  if (!result.ok) {
    const status = result.reason === 'not-found' ? 404 : result.reason === 'rate-limited' ? 429 : 502
    return Response.json({ error: result.reason }, { status, headers: noStore })
  }
  const name = result.report.profile.company_name
  const verdict = BAND[result.report.band].label

  await db
    .insert(savedCompany)
    .values({ userId, number, name, verdict })
    .onConflictDoUpdate({ target: [savedCompany.userId, savedCompany.number], set: { name, verdict } })
  return Response.json({ saved: true, number, name, verdict }, { headers: noStore })
}

export async function DELETE(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return unauthorised()
  const number = await readNumber(req)
  if (!number) return Response.json({ error: 'bad-number' }, { status: 400, headers: noStore })

  await db.delete(savedCompany).where(and(eq(savedCompany.userId, userId), eq(savedCompany.number, number)))
  return Response.json({ saved: false, number }, { headers: noStore })
}
