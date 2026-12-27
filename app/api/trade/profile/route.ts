import { and, eq, ne } from 'drizzle-orm'
import { getUserId } from '@/lib/auth'
import { requireDirectorCheck } from '@/lib/credential-review'
import { CREDENTIALS, SERVICES, isCredentialType, recommendedFor, requirementsFor } from '@/lib/credentials'
import { db } from '@/lib/db'
import { tradeAccount, tradeCredential } from '@/lib/db/schema'
import { siteOrigin } from '@/lib/check/public-report'
import { checkCompany } from '@/lib/company-watch'
import { credentialState, readiness, retryUnmatched } from '@/lib/matching'
import { limited } from '@/lib/rate-limit'
import { followPhoneChange } from '@/lib/whatsapp'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })
const PHONE = /^(?:\+44|0)\d{9,10}$/
const DISTRICT = /^[A-Z]{1,2}\d[A-Z\d]?$/

async function readBody(req: Request) {
  try {
    const body = (await req.json()) as unknown
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

async function view(userId: string) {
  const state = await readiness(userId)
  if (!state) return null
  const { account, credentials, missing, ready } = state
  // Credentials the chosen services usually need, so the screen can ask for them up front.
  const suggested = [...new Set(account.services.flatMap(service => [...requirementsFor(service, ''), ...recommendedFor(service)]))]
  return {
    profile: { phone: account.phone, areas: account.areas, services: account.services, companyNumber: account.companyNumber },
    credentials: credentials.map(row => ({
      type: row.type,
      scheme: row.scheme,
      reference: row.reference,
      expiresOn: row.expiresOn,
      state: credentialState(row),
      note: row.status === 'rejected' ? row.note : null,
      checkedOn: row.checkedAt?.toISOString().slice(0, 10) ?? null,
    })),
    suggested,
    missing,
    ready,
    catalog: Object.entries(CREDENTIALS).map(([type, spec]) => ({
      type,
      label: spec.label,
      help: spec.help,
      referenceLabel: spec.referenceLabel,
      schemes: spec.schemes ?? null,
      expires: spec.expires,
    })),
    services: SERVICES,
  }
}

export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  const result = await view(userId)
  return result ? json(result) : json({ error: 'not-a-trade-account' }, 403)
}

/** Saves the business phone, areas covered, services taken and company number. Only these fields. */
export async function PATCH(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-profile:${userId}`, 60)) return json({ error: 'rate-limited' }, 429)
  const body = await readBody(req)
  if (!body) return json({ error: 'bad-request' }, 400)

  const changes: Partial<typeof tradeAccount.$inferInsert> = {}
  let companyChanged = false
  let companyNumberChanged = false
  if ('phone' in body) {
    const phone = typeof body.phone === 'string' ? body.phone.replace(/[\s()-]/g, '') : ''
    if (!PHONE.test(phone)) return json({ error: 'bad-phone' }, 400)
    changes.phone = phone
  }
  if ('areas' in body) {
    if (!Array.isArray(body.areas) || body.areas.length > 40) return json({ error: 'bad-areas' }, 400)
    const areas = [...new Set(body.areas.map(a => (typeof a === 'string' ? a.trim().toUpperCase() : '')))]
    if (areas.some(a => !DISTRICT.test(a))) return json({ error: 'bad-areas' }, 400)
    changes.areas = areas
  }
  if ('services' in body) {
    if (!Array.isArray(body.services)) return json({ error: 'bad-services' }, 400)
    const services = [...new Set(body.services)]
    if (services.some(s => !(SERVICES as readonly unknown[]).includes(s))) return json({ error: 'bad-services' }, 400)
    changes.services = services as string[]
  }
  if ('companyNumber' in body) {
    const raw = typeof body.companyNumber === 'string' ? body.companyNumber.trim().toUpperCase().replace(/\s+/g, '') : ''
    const number = /^\d{6,8}$/.test(raw) ? raw.padStart(8, '0') : raw
    if (number && !/^(\d{8}|[A-Z]{2}\d{6})$/.test(number)) return json({ error: 'bad-company-number' }, 400)
    const [current] = await db.select({ companyNumber: tradeAccount.companyNumber, companyBlocked: tradeAccount.companyBlocked }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
    // A paused company can switch to its correct number, which is checked straight away, but can't drop the number
    // to carry on as if it were a sole trader.
    if (!number && current?.companyBlocked) return json({ error: 'company-blocked' }, 409)
    if (number !== (current?.companyNumber ?? '')) {
      // One company, one account: a number another business already gave can't be claimed again.
      if (number) {
        const [taken] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(and(eq(tradeAccount.companyNumber, number), ne(tradeAccount.userId, userId))).limit(1)
        if (taken) return json({ error: 'company-claimed' }, 409)
      }
      changes.companyNumber = number || null
      changes.companyConfirmedNumber = null
      companyNumberChanged = Boolean(number)
      changes.companyStatus = null
      // A paused company stays paused until the register confirms the new number is active.
      changes.companyBlocked = Boolean(number) && Boolean(current?.companyBlocked)
      changes.companyCheckedAt = null
      companyChanged = Boolean(number)
    }
  }
  if (!Object.keys(changes).length) return json({ error: 'nothing-to-change' }, 400)

  let row: typeof tradeAccount.$inferSelect | undefined
  try {
    ;[row] = await db.update(tradeAccount).set({ ...changes, updatedAt: new Date() }).where(eq(tradeAccount.userId, userId)).returning()
  } catch (error) {
    // Two accounts racing for the same number: the unique index lets only one through.
    if ((error as { code?: string; cause?: { code?: string } })?.code === '23505' || (error as { cause?: { code?: string } })?.cause?.code === '23505') return json({ error: 'company-claimed' }, 409)
    throw error
  }
  if (!row) return json({ error: 'not-a-trade-account' }, 403)
  // A new company number has to be confirmed against the register's directors, so the ID check goes back to review.
  if (companyNumberChanged) await requireDirectorCheck(userId)
  if (changes.phone) await followPhoneChange(userId, changes.phone).catch(() => {})
  const origin = siteOrigin(req)
  const link = (path: string) => `${origin}${path}`
  // A new company number is read from Companies House now, rather than waiting for the daily check.
  if (companyChanged) await checkCompany(userId, link)
  const result = await view(userId)
  if (result?.ready) await retryUnmatched(link)
  return json(result)
}

/** Adds or replaces a credential. Any change goes back to "pending" until the Hobwell team checks it again. */
export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`trade-credential:${userId}`, 30)) return json({ error: 'rate-limited' }, 429)
  const [account] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return json({ error: 'not-a-trade-account' }, 403)
  const body = await readBody(req)
  if (!body || !isCredentialType(body.type)) return json({ error: 'bad-type' }, 400)
  const spec = CREDENTIALS[body.type]

  const raw = typeof body.reference === 'string' ? body.reference.trim().replace(/\s+/g, ' ') : ''
  const reference = body.type === 'insurance' ? raw : raw.toUpperCase().replace(/\s+/g, '')
  if (!spec.pattern.test(reference.toUpperCase())) return json({ error: 'bad-reference' }, 400)

  let scheme: string | null = null
  if (spec.schemes) {
    if (typeof body.scheme !== 'string' || !spec.schemes.includes(body.scheme)) return json({ error: 'bad-scheme' }, 400)
    scheme = body.scheme
  }

  let expiresOn: string | null = null
  if (spec.expires) {
    const value = typeof body.expiresOn === 'string' ? body.expiresOn : ''
    const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : null
    const now = Date.now()
    if (!date || Number.isNaN(date.getTime()) || date.getTime() < now - 86_400_000 || date.getTime() > now + 6 * 365 * 86_400_000) {
      return json({ error: 'bad-expiry' }, 400)
    }
    expiresOn = value
  }

  const values = { reference, scheme, expiresOn, status: 'pending', note: null, checkedAt: null, checkedBy: null, updatedAt: new Date() }
  await db
    .insert(tradeCredential)
    .values({ userId, type: body.type, ...values })
    .onConflictDoUpdate({ target: [tradeCredential.userId, tradeCredential.type], set: values })
  return json(await view(userId))
}

export async function DELETE(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  const type = new URL(req.url).searchParams.get('type')
  if (!isCredentialType(type)) return json({ error: 'bad-type' }, 400)
  await db.delete(tradeCredential).where(and(eq(tradeCredential.userId, userId), eq(tradeCredential.type, type)))
  const result = await view(userId)
  return result ? json(result) : json({ error: 'not-a-trade-account' }, 403)
}
