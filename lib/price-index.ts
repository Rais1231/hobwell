import 'server-only'
import { createHmac } from 'node:crypto'
import { and, eq, gte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { pricePoint } from '@/lib/db/schema'
import { quoteJobs } from '@/lib/quote-check'

// The Hobwell Price Index: real prices homeowners chose to add after checking a quote on /quote-check. Opt-in,
// anonymous and never linked to a business. Nothing is shown for a job until enough different people have added
// a price, so one person (or a few) can't move the figures, and no price can be traced back to anyone.

const DAY = 86_400_000
export const MIN_PEOPLE = 10
const WINDOW_DAYS = 365
const DISTRICT = /^[A-Z]{1,2}\d[A-Z\d]?$/

/** One-way and keyed with the site secret, so each person counts once per job and can't be identified. */
export function reporterCode(ip: string) {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) return null
  return createHmac('sha256', secret).update(`hobwell:price-index:${ip}`).digest('base64url').slice(0, 22)
}

export async function parsePrice(body: Record<string, unknown>) {
  const jobs = await quoteJobs()
  const job = jobs.find(j => j.slug === body.job)
  if (!job) return { ok: false as const, reason: 'bad-job' }
  const price = Math.round(Number(body.price))
  if (!Number.isFinite(price) || price < 1 || price > 100_000) return { ok: false as const, reason: 'bad-price' }
  // Far outside the guide range is more likely a typo or a joke than a real quote, so it isn't added.
  if (price < job.low * 0.25 || price > job.high * 5) return { ok: false as const, reason: 'unusual' }
  const area = typeof body.area === 'string' ? body.area.trim().toUpperCase().replace(/\s+/g, '') : ''
  return {
    ok: true as const,
    value: { job: job.slug, price, district: DISTRICT.test(area) ? area : null, london: body.london === true, urgent: body.urgent === true },
  }
}

export async function addPrice(value: Extract<Awaited<ReturnType<typeof parsePrice>>, { ok: true }>['value'], reporter: string) {
  // Adding again for the same job replaces your earlier price rather than counting twice.
  await db
    .insert(pricePoint)
    .values({ ...value, reporter })
    .onConflictDoUpdate({ target: [pricePoint.reporter, pricePoint.job], set: { price: value.price, district: value.district, london: value.london, urgent: value.urgent, createdAt: new Date() } })
}

const quantile = (sorted: number[], q: number) => {
  const i = (sorted.length - 1) * q
  const lo = Math.floor(i)
  return sorted[lo] + (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]) * (i - lo)
}
const round5 = (n: number) => Math.round(n / 5) * 5

export type RealPrices = { people: number; middleLow: number; middleHigh: number; median: number }

/**
 * Real prices for a job over the last year: the middle half and the median, from at least MIN_PEOPLE different
 * people. Normal visits only (London and emergency prices are kept but not mixed in). Null until there's enough.
 */
export async function realPricesFor(job: string, now = new Date()): Promise<RealPrices | null> {
  const rows = await db
    .select({ price: pricePoint.price })
    .from(pricePoint)
    .where(and(eq(pricePoint.job, job), eq(pricePoint.london, false), eq(pricePoint.urgent, false), gte(pricePoint.createdAt, new Date(now.getTime() - WINDOW_DAYS * DAY))))
  if (rows.length < MIN_PEOPLE) return null
  const sorted = rows.map(r => r.price).sort((a, b) => a - b)
  return { people: rows.length, middleLow: round5(quantile(sorted, 0.25)), middleHigh: round5(quantile(sorted, 0.75)), median: round5(quantile(sorted, 0.5)) }
}
