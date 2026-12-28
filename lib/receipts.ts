import 'server-only'
import { createHash, createPrivateKey, createPublicKey, hkdfSync, sign, verify, type KeyObject } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobSignoff, tradeAccount } from '@/lib/db/schema'
import { businessViewFor } from '@/lib/shared-quotes'
import { certificatesOn } from '@/lib/signoff-files'

// Signed work receipts. Once a customer signs off a job, Hobwell issues a receipt for it: a W3C Verifiable
// Credential (v2 data model) signed as a compact JWS with Ed25519 ("vc+jwt"). Anyone can check it against the public
// key at /.well-known/hobwell-keys.json without trusting this page, so the record stands up wherever it's shown.
//
// What's signed is the public part only: the job, its area (postcode district), dates, warranty, parts, what the
// customer confirmed, the problem and put-right trail, and the business with its Companies House status on the day.
// Never the price, notes, emails, feedback or anything else personal.
//
// The signing key is derived from BETTER_AUTH_SECRET (HKDF, its own label), so there's no extra secret to manage.
// Without it, nothing is signed: receipts fail closed rather than carry a made-up signature.

export const ISSUER = 'https://hobwell.co.uk'
const PKCS8_ED25519_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex')
const b64url = (data: Buffer | string) => Buffer.from(data).toString('base64url')

let keys: { privateKey: KeyObject; jwk: { kty: 'OKP'; crv: 'Ed25519'; x: string; kid: string; alg: 'EdDSA'; use: 'sig' } } | null | undefined

function signingKeys() {
  if (keys !== undefined) return keys
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) return (keys = null)
  const seed = Buffer.from(hkdfSync('sha256', secret, 'hobwell', 'work-receipt-ed25519-v1', 32))
  const privateKey = createPrivateKey({ key: Buffer.concat([PKCS8_ED25519_PREFIX, seed]), format: 'der', type: 'pkcs8' })
  const x = (createPublicKey(privateKey).export({ format: 'jwk' }) as { x: string }).x
  const kid = createHash('sha256').update(x).digest('base64url').slice(0, 16)
  return (keys = { privateKey, jwk: { kty: 'OKP', crv: 'Ed25519', x, kid, alg: 'EdDSA', use: 'sig' } })
}

/** The public key set, for /.well-known/hobwell-keys.json. */
export function publicKeys() {
  const k = signingKeys()
  return { keys: k ? [k.jwk] : [] }
}

export const receiptUrl = (id: string) => `${ISSUER}/receipt/${id}`

export type ReceiptCredential = {
  '@context': string[]
  type: string[]
  id: string
  issuer: { id: string; name: string }
  validFrom: string
  credentialSubject: {
    type: 'CompletedHomeWork'
    work: string
    trade: string | null
    area: string | null
    startedOn: string | null
    finishedOn: string | null
    warrantyUntil: string | null
    parts: string | null
    customer: { signedOn: string | null; promiseKept: boolean | null; priceKept: boolean | null }
    trail: { type: 'problem' | 'put-right'; on: string }[]
    /** Paperwork the business attached: type and reference only. Absent on older receipts. */
    certificates?: { type: string; label: string; reference: string | null }[]
    business: { name: string; trade: string | null; hobwellRecord: string | null; companyNumber: string | null; companyStatus: string | null; checks: string[] }
  }
}

function addMonths(isoDay: string, months: number) {
  const d = new Date(`${isoDay}T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + months)
  return d.toISOString().slice(0, 10)
}

/** Signs any Hobwell credential (work receipts, trade verifications) with the same published key. */
export function signCredential(credential: { issuer: { id: string } }) {
  const k = signingKeys()
  if (!k) return null
  const header = b64url(JSON.stringify({ alg: 'EdDSA', typ: 'vc+jwt', kid: k.jwk.kid }))
  const payload = b64url(JSON.stringify(credential))
  const signature = sign(null, Buffer.from(`${header}.${payload}`), k.privateKey).toString('base64url')
  return `${header}.${payload}.${signature}`
}

/** Checks a receipt against Hobwell's public key. Returns the credential only if the signature is genuine. */
export function verifyReceipt(jws: unknown): { valid: true; credential: ReceiptCredential; kid: string } | { valid: false; reason: string } {
  if (typeof jws !== 'string' || jws.length > 20_000) return { valid: false, reason: 'not-a-receipt' }
  const parts = jws.split('.')
  if (parts.length !== 3) return { valid: false, reason: 'not-a-receipt' }
  const k = signingKeys()
  if (!k) return { valid: false, reason: 'verification-unavailable' }
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'))
    if (header.alg !== 'EdDSA' || header.kid !== k.jwk.kid) return { valid: false, reason: 'unknown-key' }
    const ok = verify(null, Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey({ key: { ...k.jwk }, format: 'jwk' }), Buffer.from(parts[2], 'base64url'))
    if (!ok) return { valid: false, reason: 'bad-signature' }
    const credential = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as ReceiptCredential
    if (credential?.issuer?.id !== ISSUER) return { valid: false, reason: 'wrong-issuer' }
    return { valid: true, credential, kid: header.kid }
  } catch {
    return { valid: false, reason: 'not-a-receipt' }
  }
}

const ID = /^[A-Za-z0-9_-]{16}$/

/**
 * What /receipt/<id> shows: the verified credential, whether the customer published the record (only then is the
 * page indexable), and the business's standing today next to its standing on the day. Signed-off jobs only; older
 * sign-offs get their receipt issued on first view.
 */
export async function receiptView(id: string) {
  if (!ID.test(id)) return null
  const [s] = await db.select({ id: jobSignoff.id, signedAt: jobSignoff.signedAt, receipt: jobSignoff.receipt, isPublic: jobSignoff.isPublic, tradeUserId: jobSignoff.tradeUserId }).from(jobSignoff).where(eq(jobSignoff.id, id)).limit(1)
  if (!s?.signedAt) return null
  const jws = s.receipt ?? (await issueReceipt(s.id))
  const checked = jws ? verifyReceipt(jws) : null
  const business = await businessViewFor(s.tradeUserId)
  return {
    id: s.id,
    jws,
    verified: checked?.valid === true,
    credential: checked?.valid ? checked.credential : null,
    isPublic: s.isPublic,
    today: business ? { companyBlocked: business.companyBlocked, recordId: business.recordId } : null,
  }
}
export type ReceiptView = NonNullable<Awaited<ReturnType<typeof receiptView>>>

/**
 * Issues (or reissues) the signed receipt for a signed-off job, from its current state. Returns null if the job
 * isn't signed off yet or signing isn't available. Never throws: callers have already done the real work.
 */
export async function issueReceipt(id: string) {
  try {
    const [s] = await db.select().from(jobSignoff).where(eq(jobSignoff.id, id)).limit(1)
    if (!s?.signedAt) return null
    const [business, [account], certificates] = await Promise.all([
      businessViewFor(s.tradeUserId),
      db.select({ companyStatus: tradeAccount.companyStatus, companyBlocked: tradeAccount.companyBlocked }).from(tradeAccount).where(eq(tradeAccount.userId, s.tradeUserId)).limit(1),
      certificatesOn(s.id).catch(() => []),
    ])
    if (!business) return null
    const now = new Date()
    const credential: ReceiptCredential = {
      // The v2 context's issuer-dependent @vocab covers the Hobwell-specific terms.
      '@context': ['https://www.w3.org/ns/credentials/v2'],
      type: ['VerifiableCredential', 'HobwellWorkReceipt'],
      id: receiptUrl(s.id),
      issuer: { id: ISSUER, name: 'Hobwell' },
      validFrom: now.toISOString(),
      credentialSubject: {
        type: 'CompletedHomeWork',
        work: s.title,
        trade: s.tradeCategory,
        area: s.postcodeArea,
        startedOn: s.startOn,
        finishedOn: s.completedOn,
        warrantyUntil: s.completedOn && s.warrantyMonths > 0 ? addMonths(s.completedOn, s.warrantyMonths) : null,
        parts: s.parts,
        customer: { signedOn: s.signedAt.toISOString().slice(0, 10), promiseKept: s.promiseKept, priceKept: s.priceKept },
        trail: (s.events ?? []).filter(e => (e.type === 'problem' || e.type === 'put-right') && typeof e.at === 'string').map(e => ({ type: e.type, on: e.at.slice(0, 10) })),
        ...(certificates.length ? { certificates } : {}),
        business: {
          name: business.name,
          trade: business.trade,
          hobwellRecord: business.recordId ? `${ISSUER}/r/${business.recordId}` : null,
          companyNumber: business.companyNumber,
          companyStatus: business.companyNumber ? (account?.companyBlocked ? `not active (${account.companyStatus ?? 'see register'})` : (account?.companyStatus ?? null)) : null,
          checks: business.credentials.map(c => c.label),
        },
      },
    }
    const jws = signCredential(credential)
    if (!jws) return null
    await db.update(jobSignoff).set({ receipt: jws, receiptAt: now }).where(eq(jobSignoff.id, s.id))
    return jws
  } catch (error) {
    console.warn('[receipts] could not issue receipt:', error instanceof Error ? error.message : error)
    return null
  }
}
