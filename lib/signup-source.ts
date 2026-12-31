import 'server-only'
import { desc, gte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobBrief, tradeAccount } from '@/lib/db/schema'

// Which ad or tagged link a business signed up from. The browser keeps the ad tags from the address it arrived on,
// for that tab only (public/hobwell/site-core.js, window.hobwellSource), and the sign-up sends them with the new trade
// account. They're checked here, never trusted as-is, and saved once.

export type SignupSource = NonNullable<typeof tradeAccount.$inferSelect['signupSource']>

const PATH = /^\/[A-Za-z0-9_\-/]{0,79}$/

// Ad platforms fill tags with campaign, ad set and ad names ("Trades – Quiet week (v2)"), so a tag is tidied to a
// safe set of characters rather than thrown away. An unfilled placeholder ("{{ad.name}}", from a preview) is dropped.
const tag = (value: unknown) => {
  if (typeof value !== 'string' || /\{\{|\}\}/.test(value)) return undefined
  const clean = value.normalize('NFKC').replace(/[–—]/g, '-').replace(/[^A-Za-z0-9 _.+\-()|:/&]/g, '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 80)
  return clean || undefined
}

/** The ad tags sent with a sign-up or job request, or null if there are none. */
export function parseSignupSource(input: unknown): SignupSource | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const raw = input as Record<string, unknown>
  const source = tag(raw.source)
  if (!source) return null
  const landing = typeof raw.landing === 'string' && PATH.test(raw.landing) ? raw.landing : undefined
  return { source, medium: tag(raw.medium), campaign: tag(raw.campaign), term: tag(raw.term), content: tag(raw.content), landing }
}

const PLACES: Record<string, string> = { facebook: 'Facebook', fb: 'Facebook', instagram: 'Instagram', ig: 'Instagram', google: 'Google', bing: 'Bing', email: 'Email', whatsapp: 'WhatsApp', flyer: 'Flyer', letter: 'Letter', homeowner: 'A homeowner’s message' }
const PAID = /(^|_)(paid|cpc|ppc|ads?)($|_)|paid_social/

/** A short label for people, like "Facebook ad · trade_recruit · quiet week · ad_b" (campaign, ad set, ad). */
export function describeSource(source: SignupSource | null | undefined) {
  if (!source) return 'No ad tag (direct, search or word of mouth)'
  const place = PLACES[source.source] ?? source.source
  const paid = source.medium && PAID.test(source.medium) ? ' ad' : ''
  return [`${place}${paid}`, source.campaign, source.term, source.content].filter(Boolean).join(' · ')
}

/** For the team: job requests in the last 90 days by the ad or tagged link that started the homeowner's visit. */
export async function briefSources() {
  const since = new Date(Date.now() - 90 * 86_400_000)
  const rows = await db.select({ source: jobBrief.source, service: jobBrief.service }).from(jobBrief).where(gte(jobBrief.createdAt, since))
  const counts = new Map<string, number>()
  for (const row of rows) {
    const label = `${describeSource(row.source)}${row.source?.landing ? ` · landed on ${row.source.landing}` : ''}`
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return { total: rows.length, bySource: [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count) }
}

/** For the team: sign-ups in the last 90 days counted by where they came from, and the latest 25. */
export async function signupSources() {
  const since = new Date(Date.now() - 90 * 86_400_000)
  const rows = await db
    .select({ businessName: tradeAccount.businessName, trade: tradeAccount.trade, signupSource: tradeAccount.signupSource, createdAt: tradeAccount.createdAt })
    .from(tradeAccount)
    .where(gte(tradeAccount.createdAt, since))
    .orderBy(desc(tradeAccount.createdAt))
  const counts = new Map<string, number>()
  for (const row of rows) {
    const label = describeSource(row.signupSource)
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return {
    total: rows.length,
    bySource: [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    recent: rows.slice(0, 25).map(row => ({ businessName: row.businessName, trade: row.trade, label: describeSource(row.signupSource), landing: row.signupSource?.landing ?? null, createdAt: row.createdAt.toISOString() })),
  }
}
