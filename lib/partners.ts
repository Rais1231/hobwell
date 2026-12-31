import 'server-only'
import { desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { partner } from '@/lib/db/schema'

// Local partners, mostly estate and letting agents, with a free check page in their name (/partners/<slug>) to send
// buyers, tenants and landlords to. It's the same free company and price checks as the rest of Hobwell. The page says
// plainly that the partner isn't recommending any business, and that the check doesn't replace their own duties.
//
// Its forms go through /partners/<slug>/go, which counts what clients did and forwards with ad tags
// (utm_source=partner, utm_campaign=<slug>), so anything that follows is credited to the partner.

export type Partner = typeof partner.$inferSelect
export const PARTNER_ACTIONS = ['check', 'quote', 'brief'] as const
export type PartnerAction = (typeof PARTNER_ACTIONS)[number]

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/

export const slugFor = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '')

export async function getPartner(slug: unknown): Promise<Partner | null> {
  if (typeof slug !== 'string' || !SLUG.test(slug)) return null
  const [row] = await db.select().from(partner).where(eq(partner.slug, slug)).limit(1)
  return row ?? null
}

export const listPartners = () => db.select().from(partner).orderBy(desc(partner.createdAt))

const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '')

function cleanWebsite(value: unknown) {
  const raw = clean(value, 200)
  if (!raw) return null
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin + (url.pathname === '/' ? '' : url.pathname) : null
  } catch {
    return null
  }
}

export async function addPartner(input: { name?: unknown; website?: unknown; town?: unknown }): Promise<{ ok: true; slug: string } | { ok: false; error: 'invalid' | 'exists' }> {
  const name = clean(input.name, 80)
  const slug = slugFor(name)
  if (name.length < 2 || !SLUG.test(slug)) return { ok: false, error: 'invalid' }
  const website = clean(input.website, 200) ? cleanWebsite(input.website) : null
  if (clean(input.website, 200) && !website) return { ok: false, error: 'invalid' }
  const inserted = await db
    .insert(partner)
    .values({ slug, name, website, town: clean(input.town, 40) || null })
    .onConflictDoNothing({ target: partner.slug })
    .returning({ slug: partner.slug })
  return inserted.length ? { ok: true, slug } : { ok: false, error: 'exists' }
}

export async function removePartner(slug: unknown) {
  if (typeof slug !== 'string' || !SLUG.test(slug)) return false
  const removed = await db.delete(partner).where(eq(partner.slug, slug)).returning({ slug: partner.slug })
  return removed.length > 0
}

export async function countVisit(slug: string) {
  await db.update(partner).set({ visits: sql`${partner.visits} + 1`, lastUsedAt: new Date() }).where(eq(partner.slug, slug))
}

export async function countAction(slug: string, action: PartnerAction) {
  const column = action === 'check' ? partner.checks : action === 'quote' ? partner.quotes : partner.briefs
  const key = action === 'check' ? 'checks' : action === 'quote' ? 'quotes' : 'briefs'
  await db.update(partner).set({ [key]: sql`${column} + 1`, lastUsedAt: new Date() }).where(eq(partner.slug, slug))
}

/** Where a partner page's form goes next, with the partner's ad tags. Only Hobwell's own pages, never a free URL. */
export function partnerDestination(origin: string, slug: string, action: PartnerAction, params: URLSearchParams) {
  const tags = { utm_source: 'partner', utm_medium: 'referral', utm_campaign: slug }
  if (action === 'check') {
    const q = (params.get('q') ?? '').trim().slice(0, 80)
    const url = new URL('/check', origin)
    url.search = new URLSearchParams({ ...(q ? { q } : {}), ...tags }).toString()
    return url
  }
  if (action === 'quote') {
    const url = new URL('/tools/quote-analyser', origin)
    const job = (params.get('job') ?? '').slice(0, 80)
    const price = (params.get('price') ?? '').replace(/[^\d.]/g, '').slice(0, 9)
    url.search = new URLSearchParams({ ...(job ? { job } : {}), ...(price ? { price } : {}), ...tags }).toString()
    url.hash = 'result'
    return url
  }
  const url = new URL('/brief', origin)
  url.search = new URLSearchParams(tags).toString()
  return url
}
