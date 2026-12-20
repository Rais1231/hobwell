import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'

// Readable profile addresses: hobwell.co.uk/p/oak-and-form instead of /r/hw_…. Chosen once, from the business name,
// and then fixed, so a link printed on a van or in Google Maps keeps working even after a rename.

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const RESERVED = new Set(['new', 'edit', 'admin', 'api', 'hobwell'])

export const isProfileSlug = (value: unknown): value is string => typeof value === 'string' && value.length <= 64 && SLUG.test(value)

function baseSlug(name: string) {
  const base = name
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(ltd|limited|llp|plc)\b\.?/g, '')
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/, '')
  return base && !RESERVED.has(base) ? base : 'business'
}

/** The business's /p/ slug, choosing and saving one the first time. Null if it has no trade account. */
export async function profileSlugFor(userId: string) {
  const [account] = await db.select({ slug: tradeAccount.profileSlug, name: tradeAccount.businessName }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return null
  if (account.slug) return account.slug
  const base = baseSlug(account.name)
  const candidates = [base, ...[2, 3, 4, 5, 6, 7, 8, 9].map(n => `${base}-${n}`), `${base}-${randomBytes(3).toString('hex')}`]
  for (const slug of candidates) {
    try {
      const [saved] = await db.update(tradeAccount).set({ profileSlug: slug }).where(and(eq(tradeAccount.userId, userId), isNull(tradeAccount.profileSlug))).returning({ slug: tradeAccount.profileSlug })
      if (saved?.slug) return saved.slug
      // Someone else set it in the meantime (another request for the same business): use theirs.
      const [now] = await db.select({ slug: tradeAccount.profileSlug }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
      if (now?.slug) return now.slug
    } catch {
      // Taken by another business (unique): try the next one.
    }
  }
  return null
}

/** The business a /p/ slug belongs to. */
export async function userIdForProfileSlug(slug: string) {
  if (!isProfileSlug(slug)) return null
  const [row] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.profileSlug, slug)).limit(1)
  return row?.userId ?? null
}
