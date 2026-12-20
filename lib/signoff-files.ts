import 'server-only'
import { del, put } from '@vercel/blob'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobSignoff, signoffFile } from '@/lib/db/schema'

// Materials receipts on a work record, in the private Blob store under receipts/<signoff id>/. The business adds
// them from its dashboard; only it and the customer (with their private link token) can open them, since receipts
// often carry a delivery address. Small files only, so they go through the server.

export const MAX_RECEIPTS = 10
const MAX_BYTES = 4 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const ID = /^[A-Za-z0-9_-]{16}$/
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/

const safeName = (name: string) => name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^[._]+/, '').slice(0, 80) || 'receipt'

/** The business adds one receipt to its own work record. */
export async function addReceipt(userId: string, signoffId: string, file: FormDataEntryValue | null) {
  if (!ID.test(signoffId)) return { ok: false as const, reason: 'not-found' }
  const [s] = await db.select({ id: jobSignoff.id }).from(jobSignoff).where(and(eq(jobSignoff.id, signoffId), eq(jobSignoff.tradeUserId, userId))).limit(1)
  if (!s) return { ok: false as const, reason: 'not-found' }
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES || !TYPES.includes(file.type)) return { ok: false as const, reason: 'bad-file' }
  const [count] = await db.select({ n: sql<number>`count(*)::int` }).from(signoffFile).where(eq(signoffFile.signoffId, s.id))
  if ((count?.n ?? 0) >= MAX_RECEIPTS) return { ok: false as const, reason: 'too-many' }
  const name = safeName(file.name)
  const blob = await put(`receipts/${s.id}/${name}`, file, { access: 'private', contentType: file.type, addRandomSuffix: true, allowOverwrite: false })
  await db.insert(signoffFile).values({ signoffId: s.id, pathname: blob.pathname, contentType: file.type, size: file.size, name })
  return { ok: true as const }
}

/** The business removes one of its receipts. */
export async function removeReceipt(userId: string, fileId: number) {
  const [row] = await db
    .select({ id: signoffFile.id, pathname: signoffFile.pathname })
    .from(signoffFile)
    .innerJoin(jobSignoff, eq(jobSignoff.id, signoffFile.signoffId))
    .where(and(eq(signoffFile.id, fileId), eq(jobSignoff.tradeUserId, userId)))
    .limit(1)
  if (!row) return false
  await db.delete(signoffFile).where(eq(signoffFile.id, row.id))
  await del(row.pathname).catch(() => {})
  return true
}

/** Receipts on a work record, for its own business or its customer. Empty for anyone else. */
export async function receiptsFor(signoffId: string, viewer: { userId?: string | null; token?: string | null }) {
  if (!ID.test(signoffId)) return []
  const [s] = await db.select({ tradeUserId: jobSignoff.tradeUserId, token: jobSignoff.customerToken }).from(jobSignoff).where(eq(jobSignoff.id, signoffId)).limit(1)
  if (!s || !canOpen(s, viewer)) return []
  const rows = await db.select().from(signoffFile).where(eq(signoffFile.signoffId, signoffId)).orderBy(signoffFile.createdAt)
  const t = viewer.token && TOKEN.test(viewer.token) ? `&t=${encodeURIComponent(viewer.token)}` : ''
  return rows.map(r => ({ id: r.id, name: r.name, type: r.contentType, url: `/api/signoff-files?id=${r.id}${t}` }))
}

/** How many receipts a record has, for anyone who can see the record (no file details). */
export async function receiptCount(signoffId: string) {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(signoffFile).where(eq(signoffFile.signoffId, signoffId))
  return row?.n ?? 0
}

function canOpen(s: { tradeUserId: string; token: string | null }, viewer: { userId?: string | null; token?: string | null }) {
  if (viewer.userId && viewer.userId === s.tradeUserId) return true
  return Boolean(viewer.token && s.token && TOKEN.test(viewer.token) && viewer.token === s.token)
}

/** One receipt file, if this viewer may open it. */
export async function openableReceipt(fileId: number, viewer: { userId?: string | null; token?: string | null }) {
  if (!Number.isInteger(fileId) || fileId < 1) return null
  const [row] = await db
    .select({ pathname: signoffFile.pathname, name: signoffFile.name, tradeUserId: jobSignoff.tradeUserId, token: jobSignoff.customerToken })
    .from(signoffFile)
    .innerJoin(jobSignoff, eq(jobSignoff.id, signoffFile.signoffId))
    .where(eq(signoffFile.id, fileId))
    .limit(1)
  return row && canOpen(row, viewer) ? { pathname: row.pathname, name: row.name } : null
}
