import 'server-only'
import { createHash } from 'node:crypto'
import { and, eq, gte, inArray, isNotNull } from 'drizzle-orm'
import { BASE_CREDENTIALS, CREDENTIALS, type CredentialType } from '@/lib/credentials'
import { db } from '@/lib/db'
import { mailboxKey } from '@/lib/mailbox'
import { jobSignoff, sharedQuote, tradeAccount, tradeCredential } from '@/lib/db/schema'
import { credentialState, trackRecordsFor } from '@/lib/matching'

export const OPEN_FORMAT = 'hobwell-open/1'
export const OPEN_ORIGIN = 'https://hobwell.co.uk'

/**
 * The open standard, v1. Anyone can mirror, rank or build on this data: a local guild, a co-op, or an honest
 * clone of Hobwell. It describes checked tradespeople who chose to be listed, and nothing private about them.
 */
export const OPEN_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: `${OPEN_ORIGIN}/api/open/v1/schema`,
  title: 'Hobwell open trades feed, v1',
  description: 'Checked tradespeople who opted in to the open directory. Contains no phone numbers, emails or home addresses.',
  type: 'object',
  required: ['format', 'generatedAt', 'licence', 'trades'],
  properties: {
    format: { const: OPEN_FORMAT },
    generatedAt: { type: 'string', format: 'date-time' },
    publisher: { type: 'string', format: 'uri' },
    licence: { type: 'string', description: 'The licence the data is published under.' },
    trades: { type: 'array', items: { $ref: '#/$defs/trade' } },
  },
  $defs: {
    trade: {
      type: 'object',
      required: ['id', 'businessName', 'trade', 'services', 'areas', 'credentials', 'trackRecord', 'available'],
      properties: {
        id: { type: 'string', description: 'Stable public identifier for this listing. Not an account ID.' },
        businessName: { type: 'string' },
        trade: { type: 'string', description: 'Main trade, e.g. "Plumbing".' },
        services: { type: 'array', items: { type: 'string' }, description: 'Brief services taken, from the Hobwell service list.' },
        areas: { type: 'array', items: { type: 'string', pattern: '^[A-Z]{1,2}[0-9][0-9A-Z]?$' }, description: 'UK postcode districts covered, e.g. "HP11".' },
        companyNumber: { type: ['string', 'null'], description: 'Companies House number, already on the public register. Null for sole traders.' },
        credentials: { type: 'array', items: { $ref: '#/$defs/credential' } },
        trackRecord: {
          type: 'object',
          required: ['periodMonths', 'jobs', 'wentAhead'],
          properties: {
            periodMonths: { const: 12 },
            jobs: { type: 'integer', minimum: 0, description: 'Jobs chosen for whose outcome was reported in the period.' },
            wentAhead: { type: 'integer', minimum: 0, description: 'Of those, how many customers said went ahead.' },
            direct: { type: 'integer', minimum: 0, description: 'Jobs arranged directly with a Hobwell quote link that the customer confirmed went as quoted. At most 3 a year count per customer inbox, and at most 12 a year in total.' },
          },
        },
        available: { type: 'boolean', description: 'False while the business has paused new work.' },
        listedSince: { type: 'string', pattern: '^\\d{4}-\\d{2}$' },
      },
    },
    credential: {
      type: 'object',
      required: ['type', 'label', 'checkedOn'],
      properties: {
        type: { type: 'string', enum: Object.keys(CREDENTIALS) },
        label: { type: 'string' },
        scheme: { type: ['string', 'null'], description: 'The register or scheme, e.g. "Gas Safe".' },
        checkedOn: { type: ['string', 'null'], format: 'date', description: 'When Hobwell checked it against the source.' },
        expiresOn: { type: ['string', 'null'], format: 'date' },
      },
    },
  },
} as const

// A listing ID that's stable but reveals nothing about the account behind it. It's also the address of the
// business's public record page (/r/<id>), so it must not change: badges and QR codes are printed with it.
const publicId = (userId: string) => 'hw_' + createHash('sha256').update(`${process.env.BETTER_AUTH_SECRET ?? ''}:open:${userId}`).digest('base64url').slice(0, 16)
export const publicIdFor = publicId
export const isPublicId = (value: string) => /^hw_[A-Za-z0-9_-]{16}$/.test(value)

export type OpenTrade = Awaited<ReturnType<typeof openTrades>>[number]

const YEAR = 365 * 86_400_000
// One customer inbox counts for at most this many direct jobs a year with the same business.
const MAX_DIRECT_PER_CUSTOMER = 3
// And at most this many direct jobs count a year in total, so they can never outweigh jobs chosen through
// Hobwell, even if someone found enough separate inboxes to confirm their own quotes.
const MAX_DIRECT_PER_YEAR = 12

/**
 * Jobs arranged directly through a quote link (lib/shared-quotes.ts) whose outcome the customer confirmed from
 * their own inbox in the last 12 months. Kept apart from jobs chosen through Hobwell, and capped per customer
 * inbox (aliases like name+1@ count as one, via mailboxKey) and per year.
 */
async function directJobsFor(userIds: string[]) {
  const totals = new Map<string, number>()
  if (!userIds.length) return totals
  // Quote-link jobs the customer confirmed went as quoted, plus jobs the customer signed off (/sign/<id>). Both are
  // counted together per customer mailbox, so a customer can't add more by using both routes.
  const since = new Date(Date.now() - YEAR)
  const [quoted, signed] = await Promise.all([
    db
      .select({ userId: sharedQuote.tradeUserId, email: sharedQuote.customerEmail })
      .from(sharedQuote)
      .where(and(inArray(sharedQuote.tradeUserId, userIds), eq(sharedQuote.status, 'confirmed'), gte(sharedQuote.outcomeAt, since))),
    db
      .select({ userId: jobSignoff.tradeUserId, email: jobSignoff.customerEmail })
      .from(jobSignoff)
      // Only jobs the customer signed off as done as agreed.
      .where(and(inArray(jobSignoff.tradeUserId, userIds), isNotNull(jobSignoff.signedAt), eq(jobSignoff.promiseKept, true), gte(jobSignoff.signedAt, since))),
  ])
  const rows = [...quoted, ...signed]
  const perCustomer = new Map<string, { userId: string; count: number }>()
  for (const row of rows) {
    const key = JSON.stringify([row.userId, mailboxKey(row.email ?? '')])
    const entry = perCustomer.get(key) ?? { userId: row.userId, count: 0 }
    entry.count++
    perCustomer.set(key, entry)
  }
  for (const { userId, count } of perCustomer.values()) totals.set(userId, Math.min(MAX_DIRECT_PER_YEAR, (totals.get(userId) ?? 0) + Math.min(count, MAX_DIRECT_PER_CUSTOMER)))
  return totals
}

/** One listed business by its public ID, or null if it isn't listed (not opted in, or ID and insurance not checked). */
export async function openTradeById(id: string) {
  if (!isPublicId(id)) return null
  return (await openTrades()).find(trade => trade.id === id) ?? null
}

/** The public record ID of the listed business with this company number, if one has claimed it. */
export async function recordIdForCompany(number: string) {
  return (await openTrades()).find(trade => trade.companyNumber === number)?.id ?? null
}

/** Listed businesses offering a service in any of these postcode districts, busiest track record first. */
export async function openTradesIn(districts: readonly string[], service?: string) {
  const wanted = new Set(districts)
  return (await openTrades())
    .filter(trade => trade.areas.some(area => wanted.has(area)) && (!service || trade.services.includes(service)))
    .sort((a, b) => b.trackRecord.wentAhead - a.trackRecord.wentAhead || a.businessName.localeCompare(b.businessName))
}

/** Opted-in trades with checked ID and insurance. Only public, non-contact fields ever leave this function. */
export async function openTrades() {
  // Companies the register shows as closed, insolvent or being struck off drop out until they're active again.
  const listed = await db.select().from(tradeAccount).where(and(eq(tradeAccount.openDirectory, true), eq(tradeAccount.companyBlocked, false))).limit(5000)
  if (!listed.length) return []
  const ids = listed.map(t => t.userId)
  const [credentials, tracks, direct] = await Promise.all([
    db.select().from(tradeCredential).where(inArray(tradeCredential.userId, ids)),
    trackRecordsFor(ids),
    directJobsFor(ids).catch(() => new Map<string, number>()),
  ])
  return listed
    .map(t => {
      const verified = credentials.filter(c => c.userId === t.userId && credentialState(c) === 'verified')
      return { t, verified }
    })
    .filter(({ verified }) => BASE_CREDENTIALS.every(type => verified.some(c => c.type === type)))
    .map(({ t, verified }) => ({
      id: publicId(t.userId),
      businessName: t.businessName,
      trade: t.trade,
      services: t.services,
      areas: t.areas,
      companyNumber: t.companyNumber,
      credentials: verified.map(c => ({
        type: c.type,
        label: CREDENTIALS[c.type as CredentialType]?.label ?? c.type,
        scheme: c.scheme,
        checkedOn: c.checkedAt?.toISOString().slice(0, 10) ?? null,
        expiresOn: c.expiresOn,
      })),
      trackRecord: { periodMonths: 12 as const, ...(tracks.get(t.userId) ?? { jobs: 0, wentAhead: 0 }), direct: direct.get(t.userId) ?? 0 },
      available: !t.pausedUntil || t.pausedUntil.getTime() < Date.now(),
      listedSince: t.createdAt.toISOString().slice(0, 7),
    }))
}
