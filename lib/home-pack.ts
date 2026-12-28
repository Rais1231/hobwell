import 'server-only'
import { and, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobSignoff, signoffFile, user } from '@/lib/db/schema'
import { receiptView, type ReceiptCredential } from '@/lib/receipts'
import { CERTIFICATE_TYPES, isCertificateType } from '@/lib/signoff-files'

// The Home Work Pack: every job a homeowner signed off through Hobwell, in one printable pack with each signed
// receipt (lib/receipts.ts), for selling, remortgaging or a surveyor. Jobs are matched to the account's email exactly,
// and only once that email is verified, so nobody can see another person's work history by signing up with their
// address. It shows only what each signed receipt already says: never prices, notes or feedback.

export type HomePack =
  | { ok: false; reason: 'unverified' }
  | { ok: true; email: string; jobs: { id: string; jws: string | null; verified: boolean; credential: ReceiptCredential | null; certificates: { type: string | null; label: string; reference: string | null; url: string }[] }[] }

export async function homePack(userId: string): Promise<HomePack | null> {
  const [account] = await db.select({ email: user.email, verified: user.emailVerified }).from(user).where(eq(user.id, userId)).limit(1)
  if (!account) return null
  if (!account.verified) return { ok: false, reason: 'unverified' }
  const rows = await db
    .select({ id: jobSignoff.id, token: jobSignoff.customerToken })
    .from(jobSignoff)
    .where(and(isNotNull(jobSignoff.signedAt), sql`lower(${jobSignoff.customerEmail}) = ${account.email.trim().toLowerCase()}`))
    .orderBy(desc(jobSignoff.completedOn), desc(jobSignoff.signedAt))
    .limit(200)
  // Certificate files open through the customer's own private link token, which this verified owner is entitled to.
  const files = rows.length
    ? await db
        .select({ id: signoffFile.id, signoffId: signoffFile.signoffId, type: signoffFile.certType, reference: signoffFile.certRef })
        .from(signoffFile)
        .where(and(inArray(signoffFile.signoffId, rows.map(r => r.id)), eq(signoffFile.kind, 'certificate')))
        .orderBy(signoffFile.createdAt)
    : []
  const jobs = []
  for (const r of rows) {
    const view = await receiptView(r.id)
    if (!view) continue
    const certificates = files
      .filter(f => f.signoffId === r.id)
      .map(f => ({ type: f.type, label: isCertificateType(f.type) ? CERTIFICATE_TYPES[f.type] : 'Certificate', reference: f.reference, url: `/api/signoff-files?id=${f.id}${r.token ? `&t=${encodeURIComponent(r.token)}` : ''}` }))
    jobs.push({ id: view.id, jws: view.jws, verified: view.verified, credential: view.credential, certificates })
  }
  return { ok: true, email: account.email, jobs }
}
