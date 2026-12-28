import 'server-only'
import { and, desc, eq, isNotNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobSignoff, user } from '@/lib/db/schema'
import { receiptView, type ReceiptCredential } from '@/lib/receipts'

// The Home Work Pack: every job a homeowner signed off through Hobwell, in one printable pack with each signed
// receipt (lib/receipts.ts), for selling, remortgaging or a surveyor. Jobs are matched to the account's email exactly,
// and only once that email is verified, so nobody can see another person's work history by signing up with their
// address. It shows only what each signed receipt already says: never prices, notes or feedback.

export type HomePack =
  | { ok: false; reason: 'unverified' }
  | { ok: true; email: string; jobs: { id: string; jws: string | null; verified: boolean; credential: ReceiptCredential | null }[] }

export async function homePack(userId: string): Promise<HomePack | null> {
  const [account] = await db.select({ email: user.email, verified: user.emailVerified }).from(user).where(eq(user.id, userId)).limit(1)
  if (!account) return null
  if (!account.verified) return { ok: false, reason: 'unverified' }
  const rows = await db
    .select({ id: jobSignoff.id })
    .from(jobSignoff)
    .where(and(isNotNull(jobSignoff.signedAt), sql`lower(${jobSignoff.customerEmail}) = ${account.email.trim().toLowerCase()}`))
    .orderBy(desc(jobSignoff.completedOn), desc(jobSignoff.signedAt))
    .limit(200)
  const jobs = []
  for (const r of rows) {
    const view = await receiptView(r.id)
    if (view) jobs.push({ id: view.id, jws: view.jws, verified: view.verified, credential: view.credential })
  }
  return { ok: true, email: account.email, jobs }
}
