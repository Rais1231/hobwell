import 'server-only'
import { del, head } from '@vercel/blob'
import { and, eq, inArray, lt, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { briefMatch, briefMedia, jobBrief } from '@/lib/db/schema'

// Photos and short videos on a job brief, in the private Blob store. The rules, all checked on the server:
//   - only the brief's own customer can add or remove them, while the brief is still open
//   - only that customer and the professionals matched to the brief can see them
//   - stored under briefs/<ref>/, a single safe file name each, at most MAX_FILES per brief
//   - deleted RETENTION_DAYS after the brief was posted

export const MAX_FILES = 6
export const MAX_BYTES = 50 * 1024 * 1024
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'video/mp4', 'video/quicktime', 'video/webm']
const RETENTION_DAYS = 120
const OPEN = ['open', 'unmatched']
const REF = /^HB-[A-Z0-9]{6}$/
const NAME = /^[a-zA-Z0-9_-][a-zA-Z0-9._-]{0,149}$/

/** The brief a media pathname belongs to, if it's a well-formed briefs/<ref>/<name> path. */
export function refOfPath(pathname: unknown) {
  if (typeof pathname !== 'string') return null
  const parts = pathname.split('/')
  return parts.length === 3 && parts[0] === 'briefs' && REF.test(parts[1]) && NAME.test(parts[2]) ? parts[1] : null
}

/** The customer's own open brief, by reference, or null. */
export async function ownOpenBrief(userId: string, ref: string) {
  if (!REF.test(ref)) return null
  const [brief] = await db.select({ id: jobBrief.id, ref: jobBrief.ref, status: jobBrief.status }).from(jobBrief).where(and(eq(jobBrief.ref, ref), eq(jobBrief.userId, userId))).limit(1)
  return brief && OPEN.includes(brief.status) ? brief : null
}

export async function mediaCount(briefId: number) {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(briefMedia).where(eq(briefMedia.briefId, briefId))
  return row?.n ?? 0
}

/**
 * Records an upload after checking it really is in the store, under this brief, of an allowed type and size.
 * Safe to call twice (from the browser and from Blob's upload-completed callback).
 */
export async function recordUpload(brief: { id: number; ref: string }, pathname: string) {
  if (refOfPath(pathname) !== brief.ref) return { ok: false as const, reason: 'bad-path' }
  const blob = await head(pathname).catch(() => null)
  if (!blob) return { ok: false as const, reason: 'not-found' }
  if (!ALLOWED_TYPES.includes(blob.contentType) || blob.size > MAX_BYTES) {
    await del(pathname).catch(() => {})
    return { ok: false as const, reason: 'bad-file' }
  }
  // Uploads for one brief are recorded one at a time, so several finishing together can't pass MAX_FILES.
  const recorded = await db.transaction(async tx => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`brief-media:${brief.id}`}))`)
    const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(briefMedia).where(eq(briefMedia.briefId, brief.id))
    if (n >= MAX_FILES) return false
    await tx.insert(briefMedia).values({ briefId: brief.id, pathname, contentType: blob.contentType, size: blob.size }).onConflictDoNothing()
    return true
  })
  if (!recorded) {
    // Refused files are deleted now: with no row, the retention clean-up would never find them.
    await del(pathname).catch(() => {})
    return { ok: false as const, reason: 'too-many' }
  }
  return { ok: true as const }
}

/** Whether this signed-in user may see this media file: the brief's customer, or a professional matched to it. */
export async function canView(userId: string, pathname: string) {
  const ref = refOfPath(pathname)
  if (!ref) return false
  const [row] = await db
    .select({ briefId: briefMedia.briefId, owner: jobBrief.userId })
    .from(briefMedia)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMedia.briefId))
    .where(and(eq(briefMedia.pathname, pathname), eq(jobBrief.ref, ref)))
    .limit(1)
  if (!row) return false
  if (row.owner === userId) return true
  const [match] = await db.select({ id: briefMatch.id }).from(briefMatch).where(and(eq(briefMatch.briefId, row.briefId), eq(briefMatch.tradeUserId, userId))).limit(1)
  return Boolean(match)
}

/** The customer removes one of their files from an open brief. */
export async function removeUpload(userId: string, pathname: string) {
  const ref = refOfPath(pathname)
  const brief = ref ? await ownOpenBrief(userId, ref) : null
  if (!brief) return false
  const [gone] = await db.delete(briefMedia).where(and(eq(briefMedia.briefId, brief.id), eq(briefMedia.pathname, pathname))).returning({ id: briefMedia.id })
  if (gone) await del(pathname).catch(() => {})
  return Boolean(gone)
}

/** Media for these briefs, as { briefId → [{ url, type }] } using the private delivery route. */
export async function mediaFor(briefIds: number[]) {
  const out = new Map<number, { url: string; type: 'image' | 'video'; pathname: string }[]>()
  if (!briefIds.length) return out
  const rows = await db.select().from(briefMedia).where(inArray(briefMedia.briefId, briefIds)).orderBy(briefMedia.createdAt)
  for (const r of rows) {
    const list = out.get(r.briefId) ?? []
    list.push({ url: `/api/briefs/media/file?pathname=${encodeURIComponent(r.pathname)}`, type: r.contentType.startsWith('video/') ? 'video' : 'image', pathname: r.pathname })
    out.set(r.briefId, list)
  }
  return out
}

/** Daily: deletes media from briefs posted more than RETENTION_DAYS ago. */
export async function deleteOldMedia() {
  const old = await db
    .select({ id: briefMedia.id, pathname: briefMedia.pathname })
    .from(briefMedia)
    .innerJoin(jobBrief, eq(jobBrief.id, briefMedia.briefId))
    .where(lt(jobBrief.createdAt, new Date(Date.now() - RETENTION_DAYS * 86_400_000)))
    .limit(500)
  if (!old.length) return 0
  await del(old.map(o => o.pathname)).catch(error => console.warn('[media] delete failed:', error instanceof Error ? error.message : error))
  await db.delete(briefMedia).where(inArray(briefMedia.id, old.map(o => o.id)))
  return old.length
}
