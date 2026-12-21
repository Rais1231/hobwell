import { desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jobBrief, matchFee, savedCompany, tradeAccount, tradeBilling, tradeCredential, user } from '@/lib/db/schema'
import { helpersForExport } from '@/lib/family-helpers'
import { customerBriefs, tradeJobs } from '@/lib/matching'
import { listReminders } from '@/lib/reminders'
import { listQuotes } from '@/lib/shared-quotes'
import { listSignoffs } from '@/lib/signoffs'

/**
 * Everything Hobwell holds about one person, as they would see it on their own pages.
 * Built only from rows keyed to this user, using the same views the site shows them, so it can never include
 * anyone else's private details. Internal fields (staff reviewer IDs, Stripe IDs) are left out.
 */
export async function exportFor(userId: string) {
  const [person] = await db.select().from(user).where(eq(user.id, userId)).limit(1)
  if (!person) return null

  const [saved, briefs, quotes, trade, credentials, billing, fees] = await Promise.all([
    db.select({ number: savedCompany.number, name: savedCompany.name, verdict: savedCompany.verdict, savedAt: savedCompany.createdAt }).from(savedCompany).where(eq(savedCompany.userId, userId)),
    db.select().from(jobBrief).where(eq(jobBrief.userId, userId)).orderBy(desc(jobBrief.createdAt)),
    customerBriefs(userId, { all: true }),
    db.select().from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1),
    db.select().from(tradeCredential).where(eq(tradeCredential.userId, userId)),
    db.select().from(tradeBilling).where(eq(tradeBilling.userId, userId)).limit(1),
    db.select().from(matchFee).where(eq(matchFee.userId, userId)).orderBy(desc(matchFee.createdAt)),
  ])
  const checkins = await listReminders(userId)
  const quotesByBrief = new Map(quotes.map(b => [b.id, b.quotes]))
  const isTrade = trade.length > 0

  return {
    exportedAt: new Date().toISOString(),
    format: 'hobwell-export/1',
    note: 'Everything Hobwell holds about you. Card numbers are never stored by Hobwell; only the card brand and last four digits are.',
    account: { name: person.name, email: person.email, emailVerified: person.emailVerified, createdAt: person.createdAt },
    savedCompanies: saved,
    checkIns: { emailReminders: checkins.emails, items: checkins.reminders },
    familyHelpers: await helpersForExport(userId),
    briefs: briefs.map(b => ({
      ref: b.ref,
      service: b.service,
      title: b.title,
      job: b.job,
      scope: b.scope,
      access: b.access,
      timing: b.timing,
      location: b.location,
      address: b.address,
      phone: b.phone,
      priceGuide: b.rangeLow != null ? { low: b.rangeLow, high: b.rangeHigh } : null,
      status: b.status,
      createdAt: b.createdAt,
      quotes: quotesByBrief.get(b.id) ?? [],
    })),
    trade: isTrade
      ? {
          business: {
            businessName: trade[0].businessName,
            trade: trade[0].trade,
            phone: trade[0].phone,
            areas: trade[0].areas,
            services: trade[0].services,
            companyNumber: trade[0].companyNumber,
            pausedUntil: trade[0].pausedUntil,
            createdAt: trade[0].createdAt,
          },
          credentials: credentials.map(c => ({ type: c.type, scheme: c.scheme, reference: c.reference, expiresOn: c.expiresOn, status: c.status, checkedAt: c.checkedAt, addedAt: c.createdAt })),
          jobs: await tradeJobs(userId, { all: true }),
          card: billing[0] ? { brand: billing[0].cardBrand, last4: billing[0].cardLast4, expires: billing[0].cardExp, live: billing[0].livemode } : null,
          matchFees: fees.map(f => ({ band: f.band, amountPence: f.amountPence, currency: f.currency, status: f.status, chargedAt: f.chargedAt, refundedAt: f.refundedAt, createdAt: f.createdAt })),
          quoteLinks: await listQuotes(userId, { all: true }),
          signoffRecords: await listSignoffs(userId),
        }
      : null,
  }
}
