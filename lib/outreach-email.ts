import 'server-only'
import { generateText, Output } from 'ai'
import { and, eq, gte, inArray, isNotNull } from 'drizzle-orm'
import { z } from 'zod'
import { siteContact } from '@/lib/check/site-lookup'
import { localCompanies } from '@/lib/check/local-companies'
import { db } from '@/lib/db'
import { companyPost, jobBrief, tradeAccount, tradeOutreach } from '@/lib/db/schema'
import { MATCH_FEE_BANDS } from '@/lib/match-fees'
import { openTradesIn } from '@/lib/open-standard'
import { TOWNS, townBySlug } from '@/lib/towns'

// The outreach pipeline behind "Trades you're approaching" (admin): find local trade companies on the register, confirm
// their website and business email, and draft a short, personal email a staff member sends from their own mailbox.
//
// The rules it follows, and why:
//   - Limited companies only (the register lists nothing else), so PECR's corporate-subscriber rule applies: B2B email
//     is allowed with the sender identified and a simple way to opt out. Role addresses (info@, office@) are preferred.
//   - Sent by a person from their own mailbox, never through Hobwell's Resend account: Resend doesn't allow unsolicited
//     email, and the app's own emails (job alerts, receipts) depend on that sending domain staying in good standing.
//   - Every fact in a draft is one we hold: the register entry, Hobwell's real fees, and live counts of open jobs and
//     listed businesses in that area. The model is told never to add others, and the opt-out and company details are
//     added by code, not written by the model.
//   - "Not interested", a postcard opt-out or having joined stops drafts for good.
//   - Gas Safe, NICEIC and NAPIT have no public API and don't allow scraping, so drafts never mention registrations.

const MODEL = 'anthropic/claude-sonnet-5.5'
const IMPORT_MAX = 100
const DEMAND_DAYS = 60
// The trade codes the pipeline imports: electrical, plumbing and heating, roofing.
const OUTREACH_SIC = /^(43210|43220|43910)$/
const SERVICES_FOR: [RegExp, string[], string][] = [
  [/^4322/, ['Plumbing', 'Heating'], 'plumbing and heating'],
  [/^4321/, ['Electrical'], 'electrical'],
  [/^4391/, ['Roofing & driveways'], 'roofing'],
]
const pounds = (pence: number) => `£${(pence / 100).toLocaleString('en-GB')}`
const fees = Object.values(MATCH_FEE_BANDS).map(b => b.pence)
const FEE_RANGE = `${pounds(Math.min(...fees))} to ${pounds(Math.max(...fees))}`

/** Towns the import can search, for the admin picker. */
export const outreachTowns = () => TOWNS.map(t => ({ slug: t.slug, name: t.name }))

/** Step A: adds a town's active electrical, plumbing and roofing companies, skipping any that joined or opted out. */
export async function importLocalCompanies(townSlug: unknown) {
  const town = typeof townSlug === 'string' ? townBySlug(townSlug) : null
  if (!town) return { ok: false as const, error: 'bad-town' }
  const found = (await localCompanies(town)).filter(c => c.sic.some(code => OUTREACH_SIC.test(code)))
  if (!found.length) return { ok: true as const, added: 0, found: 0 }
  const numbers = found.map(c => c.number)
  const [joined, optedOut] = await Promise.all([
    db.select({ n: tradeAccount.companyNumber }).from(tradeAccount).where(inArray(tradeAccount.companyNumber, numbers)),
    db.select({ n: companyPost.companyNumber }).from(companyPost).where(and(inArray(companyPost.companyNumber, numbers), isNotNull(companyPost.optedOutAt))),
  ])
  const skip = new Set([...joined.map(j => j.n), ...optedOut.map(o => o.n)])
  const rows = found
    .filter(c => !skip.has(c.number))
    .slice(0, IMPORT_MAX)
    .map(c => ({
      companyNumber: c.number,
      name: c.name,
      trade: SERVICES_FOR.find(([re]) => c.sic.some(code => re.test(code)))?.[2] ?? null,
      area: `${town.name} ${c.district}`,
      since: c.incorporated?.slice(0, 4) ?? null,
    }))
  const added = rows.length ? await db.insert(tradeOutreach).values(rows).onConflictDoNothing({ target: tradeOutreach.companyNumber }).returning({ id: tradeOutreach.id }) : []
  return { ok: true as const, added: added.length, found: found.length }
}

/** Step B: checks the website shows this company's number, and saves it with the best business email found. */
export async function findContact(id: unknown, website: unknown) {
  if (typeof id !== 'number' || !Number.isInteger(id) || typeof website !== 'string' || website.length > 300) return { ok: false as const, error: 'bad-request' }
  const [row] = await db.select().from(tradeOutreach).where(eq(tradeOutreach.id, id)).limit(1)
  if (!row) return { ok: false as const, error: 'not-found' }
  const result = await siteContact(website, row.companyNumber)
  if (!result.ok) return { ok: false as const, error: result.reason }
  // Only a site that shows this company's own number is saved, so emails never go to a similarly named business.
  if (result.confirmed) await db.update(tradeOutreach).set({ website: `https://${result.host}`, email: result.emails[0] ?? row.email, updatedAt: new Date() }).where(eq(tradeOutreach.id, id))
  return { ok: true as const, confirmed: result.confirmed, host: result.host, emails: result.emails }
}

const draftSchema = z.object({ subject: z.string().max(90), body: z.string().max(1200) })

// The register stores names in capitals ("RGH GAS LIMITED"), which reads like a mail merge. Two-letter words and
// three-letter words with no vowel stay as initials (UK, RGH); the rest become title case ("RGH Gas Limited").
const isInitials = (word: string) => /^[A-Z]{2}$/.test(word) || (/^[A-Z]{3}$/.test(word) && !/[AEIOU]/.test(word))
const displayName = (name: string) =>
  name
    .split(/\s+/)
    .map(word => (isInitials(word) && !/^(OF|TO|IN)$/.test(word) ? word : word === '&' ? word : word.charAt(0) + word.slice(1).toLowerCase()))
    .join(' ')
    .replace(/\bLtd\b/gi, 'Ltd')

/** The facts a draft may use, and nothing else. */
async function factsFor(row: typeof tradeOutreach.$inferSelect) {
  const district = row.area?.split(' ').at(-1) ?? ''
  const town = TOWNS.find(t => t.districts.some(d => d.code === district))
  const services = SERVICES_FOR.find(([, , label]) => label === row.trade)?.[1] ?? []
  const since = new Date(Date.now() - DEMAND_DAYS * 86_400_000)
  const openJobs = district && services.length
    ? (await db.select({ id: jobBrief.id }).from(jobBrief).where(and(eq(jobBrief.outward, district), inArray(jobBrief.service, services), inArray(jobBrief.status, ['open', 'unmatched']), gte(jobBrief.createdAt, since)))).length
    : 0
  const listed = district && services[0] ? (await openTradesIn([district], services[0]).catch(() => [])).length : 0
  return {
    company: displayName(row.name),
    trade: row.trade,
    town: town?.name ?? row.area,
    district,
    registeredSince: row.since,
    openJobsInTheirAreaLast60Days: openJobs,
    checkedBusinessesListedForTheirTradeInTheirPostcodeDistrict: listed,
    hobwell: {
      what: 'A UK site where homeowners send a clear written brief and get up to three quotes from checked local businesses.',
      cost: `Free to join. No monthly fee, no lead fees. One fixed match fee of ${FEE_RANGE}, set by job size, charged only when a customer chooses their quote, refunded in full if the customer doesn’t reply within 7 days.`,
      checks: 'ID and public liability insurance checked before they get jobs, plus registrations like Gas Safe where the work needs them.',
      perJob: 'Each job goes to at most three checked businesses.',
    },
  }
}

const SYSTEM = `You write one short first email from a person at Hobwell to a UK limited company in the building trades, inviting them to join.
Rules:
- Use ONLY the facts in the JSON. Never invent or imply anything else: no "I saw your reviews/website/van", no ratings, no Gas Safe, NICEIC or other registrations, no customers, no urgency.
- If openJobsInTheirAreaLast60Days is 0, don't mention jobs waiting at all. If it is above 0, you may state that exact number and the 60-day period, nothing more.
- Both counts are for their postcode district only (the "district" field, e.g. HP14), never the whole town. If checkedBusinessesListedForTheirTradeInTheirPostcodeDistrict is 0–2, you may say that few or no checked businesses in their trade are listed in that district yet, naming the district.
- Personal and specific: their company name, trade and town. Plain British English, friendly and direct, no hype or exclamation marks. Under 110 words for the body.
- Include the link https://hobwell.co.uk/join once.
- Don't add a greeting name, a sign-off, an unsubscribe line or company details: those are added afterwards. Start with "Hello," and end with the last sentence of the message.
- Subject: under 60 characters, natural, about their trade and town, e.g. "Plumbing and heating jobs in High Wycombe". Not salesy, no company name in capitals.`

const FOOTER = (sender: string) =>
  `\n\n${sender}\nHobwell\n\nHobwell Ltd, company 17643305, 84 Hughenden Road, High Wycombe HP13 5DU.\nWe found your company on the Companies House register. If you’d rather not hear from us, just reply “no thanks” and we won’t contact you again.`

/** Step C: a draft for staff to check and send from their own mailbox. Null when this company mustn't be emailed. */
export async function draftEmail(id: unknown, senderName: string) {
  if (typeof id !== 'number' || !Number.isInteger(id)) return { ok: false as const, error: 'bad-request' }
  const [row] = await db.select().from(tradeOutreach).where(eq(tradeOutreach.id, id)).limit(1)
  if (!row) return { ok: false as const, error: 'not-found' }
  if (row.status === 'not-interested') return { ok: false as const, error: 'opted-out' }
  const [[joined], [post]] = await Promise.all([
    db.select({ n: tradeAccount.companyNumber }).from(tradeAccount).where(eq(tradeAccount.companyNumber, row.companyNumber)).limit(1),
    db.select({ optedOutAt: companyPost.optedOutAt }).from(companyPost).where(eq(companyPost.companyNumber, row.companyNumber)).limit(1),
  ])
  if (joined) return { ok: false as const, error: 'joined' }
  if (post?.optedOutAt) return { ok: false as const, error: 'opted-out' }

  const facts = await factsFor(row)
  let draft: z.infer<typeof draftSchema>
  try {
    const { output } = await generateText({ model: MODEL, system: SYSTEM, prompt: JSON.stringify(facts, null, 2), output: Output.object({ schema: draftSchema }) })
    draft = output
  } catch (error) {
    console.warn('[outreach] AI draft failed, using the plain version:', error instanceof Error ? error.message : error)
    draft = {
      subject: `${facts.trade ? `${facts.trade[0].toUpperCase()}${facts.trade.slice(1)} jobs` : 'Local jobs'} in ${facts.town} on Hobwell`,
      body: `Hello,\n\nI’m getting in touch because ${facts.company} is registered in ${facts.town}${facts.trade ? ` as a ${facts.trade} company` : ''}. Hobwell is a local site where homeowners send a clear written brief and get up to three quotes from checked businesses. It’s free to join, with no monthly or lead fees: you pay one fixed fee of ${FEE_RANGE} only when a customer chooses your quote, refunded if they don’t reply within 7 days.\n\nIf that sounds useful, you can join at https://hobwell.co.uk/join`,
    }
  }
  return { ok: true as const, to: row.email, subject: draft.subject.trim(), body: `${draft.body.trim()}${FOOTER(senderName)}`, facts }
}
