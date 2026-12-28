import 'server-only'
import { del, put } from '@vercel/blob'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobSignoff, signoffFile } from '@/lib/db/schema'

// Materials receipts and certificates on a work record, in the private Blob store under receipts/<signoff id>/ and
// certificates/<signoff id>/. The business adds them from its dashboard; only it and the customer (with their private
// link token) can open them, since they often carry an address. Small files only, so they go through the server.
// A certificate's type and reference (never the file) also go into the job's signed receipt, so the Home Work Pack
// can show which paperwork came with the work.

export const MAX_RECEIPTS = 10
export const MAX_CERTIFICATES = 6

/** The paperwork the law or a scheme gives you for home work, in the words people see on the certificate. */
export const CERTIFICATE_TYPES = {
  eic: 'Electrical Installation Certificate (EIC)',
  meiwc: 'Minor Electrical Installation Works Certificate',
  eicr: 'Electrical Installation Condition Report (EICR)',
  'gas-safety': 'Gas Safety Record',
  benchmark: 'Boiler commissioning checklist (Benchmark)',
  'building-regs': 'Building Regulations compliance certificate',
  'building-control': 'Building control completion certificate',
  fensa: 'FENSA or CERTASS certificate (windows and doors)',
  hetas: 'HETAS certificate (stove or flue)',
  fgas: 'F-Gas installation record (air conditioning or heat pump)',
  mcs: 'MCS certificate (heat pump or solar)',
  other: 'Other certificate',
} as const
export type CertificateType = keyof typeof CERTIFICATE_TYPES
export const isCertificateType = (value: unknown): value is CertificateType => typeof value === 'string' && value in CERTIFICATE_TYPES
const MAX_BYTES = 4 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const ID = /^[A-Za-z0-9_-]{16}$/
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/

const safeName = (name: string) => name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^[._]+/, '').slice(0, 80) || 'receipt'

/**
 * Saves a file's row only if the job is still under its limit. The job row is locked first, so uploads sent at the
 * same moment are counted one after another instead of all passing the check. The uploaded blob is removed when
 * the limit was reached in the meantime.
 */
async function saveWithinLimit(signoffId: string, kind: 'receipt' | 'certificate', max: number, pathname: string, values: typeof signoffFile.$inferInsert) {
  const saved = await db.transaction(async tx => {
    await tx.execute(sql`select 1 from job_signoff where id = ${signoffId} for update`)
    const [c] = await tx.select({ n: sql<number>`count(*)::int` }).from(signoffFile).where(and(eq(signoffFile.signoffId, signoffId), eq(signoffFile.kind, kind)))
    if ((c?.n ?? 0) >= max) return false
    await tx.insert(signoffFile).values(values)
    return true
  })
  if (!saved) await del(pathname).catch(() => {})
  return saved
}

/** The business adds one receipt to its own work record. */
export async function addReceipt(userId: string, signoffId: string, file: FormDataEntryValue | null) {
  if (!ID.test(signoffId)) return { ok: false as const, reason: 'not-found' }
  const [s] = await db.select({ id: jobSignoff.id }).from(jobSignoff).where(and(eq(jobSignoff.id, signoffId), eq(jobSignoff.tradeUserId, userId))).limit(1)
  if (!s) return { ok: false as const, reason: 'not-found' }
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES || !TYPES.includes(file.type)) return { ok: false as const, reason: 'bad-file' }
  const [count] = await db.select({ n: sql<number>`count(*)::int` }).from(signoffFile).where(and(eq(signoffFile.signoffId, s.id), eq(signoffFile.kind, 'receipt')))
  if ((count?.n ?? 0) >= MAX_RECEIPTS) return { ok: false as const, reason: 'too-many' }
  const name = safeName(file.name)
  const blob = await put(`receipts/${s.id}/${name}`, file, { access: 'private', contentType: file.type, addRandomSuffix: true, allowOverwrite: false })
  if (!(await saveWithinLimit(s.id, 'receipt', MAX_RECEIPTS, blob.pathname, { signoffId: s.id, pathname: blob.pathname, contentType: file.type, size: file.size, name })))
    return { ok: false as const, reason: 'too-many' }
  return { ok: true as const }
}

/** The business attaches a certificate to its own work record, with its type and reference number. */
export async function addCertificate(userId: string, signoffId: string, file: FormDataEntryValue | null, type: unknown, reference: unknown) {
  if (!ID.test(signoffId)) return { ok: false as const, reason: 'not-found' }
  const [s] = await db.select({ id: jobSignoff.id }).from(jobSignoff).where(and(eq(jobSignoff.id, signoffId), eq(jobSignoff.tradeUserId, userId))).limit(1)
  if (!s) return { ok: false as const, reason: 'not-found' }
  if (!isCertificateType(type)) return { ok: false as const, reason: 'bad-type' }
  const ref = typeof reference === 'string' ? reference.replace(/\s+/g, ' ').trim().slice(0, 60) : ''
  if (ref && !/^[A-Za-z0-9 ./-]+$/.test(ref)) return { ok: false as const, reason: 'bad-reference' }
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES || !TYPES.includes(file.type)) return { ok: false as const, reason: 'bad-file' }
  const [count] = await db.select({ n: sql<number>`count(*)::int` }).from(signoffFile).where(and(eq(signoffFile.signoffId, s.id), eq(signoffFile.kind, 'certificate')))
  if ((count?.n ?? 0) >= MAX_CERTIFICATES) return { ok: false as const, reason: 'too-many' }
  const name = safeName(file.name)
  const blob = await put(`certificates/${s.id}/${name}`, file, { access: 'private', contentType: file.type, addRandomSuffix: true, allowOverwrite: false })
  if (!(await saveWithinLimit(s.id, 'certificate', MAX_CERTIFICATES, blob.pathname, { signoffId: s.id, pathname: blob.pathname, contentType: file.type, size: file.size, name, kind: 'certificate', certType: type, certRef: ref || null })))
    return { ok: false as const, reason: 'too-many' }
  return { ok: true as const }
}

/** Certificate types and references for a job, for its signed receipt (no files, no names). */
export async function certificatesOn(signoffId: string) {
  const rows = await db
    .select({ type: signoffFile.certType, reference: signoffFile.certRef })
    .from(signoffFile)
    .where(and(eq(signoffFile.signoffId, signoffId), eq(signoffFile.kind, 'certificate')))
    .orderBy(signoffFile.createdAt)
  return rows.filter(r => isCertificateType(r.type)).map(r => ({ type: r.type as CertificateType, label: CERTIFICATE_TYPES[r.type as CertificateType], reference: r.reference }))
}

/** The business removes one of its receipts. */
export async function removeReceipt(userId: string, fileId: number) {
  const [row] = await db
    .select({ id: signoffFile.id, pathname: signoffFile.pathname, signoffId: signoffFile.signoffId, kind: signoffFile.kind })
    .from(signoffFile)
    .innerJoin(jobSignoff, eq(jobSignoff.id, signoffFile.signoffId))
    .where(and(eq(signoffFile.id, fileId), eq(jobSignoff.tradeUserId, userId)))
    .limit(1)
  if (!row) return false
  await db.delete(signoffFile).where(eq(signoffFile.id, row.id))
  await del(row.pathname).catch(() => {})
  return { signoffId: row.signoffId, kind: row.kind }
}

/** Receipts on a work record, for its own business or its customer. Empty for anyone else. */
export async function receiptsFor(signoffId: string, viewer: { userId?: string | null; token?: string | null }) {
  if (!ID.test(signoffId)) return []
  const [s] = await db.select({ tradeUserId: jobSignoff.tradeUserId, token: jobSignoff.customerToken }).from(jobSignoff).where(eq(jobSignoff.id, signoffId)).limit(1)
  if (!s || !canOpen(s, viewer)) return []
  const rows = await db.select().from(signoffFile).where(eq(signoffFile.signoffId, signoffId)).orderBy(signoffFile.createdAt)
  const t = viewer.token && TOKEN.test(viewer.token) ? `&t=${encodeURIComponent(viewer.token)}` : ''
  return rows.map(r => ({ id: r.id, name: r.name, type: r.contentType, kind: r.kind, certificate: r.kind === 'certificate' && isCertificateType(r.certType) ? CERTIFICATE_TYPES[r.certType] : null, reference: r.certRef, url: `/api/signoff-files?id=${r.id}${t}` }))
}

/** How many receipts a record has, for anyone who can see the record (no file details). */
export async function receiptCount(signoffId: string) {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(signoffFile).where(and(eq(signoffFile.signoffId, signoffId), eq(signoffFile.kind, 'receipt')))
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
