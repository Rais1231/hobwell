import 'server-only'
import { and, desc, eq, gte, inArray, min, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { gazetteNotice, tradeAccount } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'

// Winding-up petitions from The Gazette, the UK's official public record (Open Government Licence; company notices
// only, never personal ones). A petition is a creditor asking the court to close a company, and usually appears
// weeks before Companies House shows anything, so it's the earliest public warning there is.
//
// The Gazette's fair-use rules: crawl overnight (9pm to 7am UK time), at most 5 requests per 10 seconds, with a
// User-Agent that says who we are. The nightly run (02:00 UTC) makes at most two requests: the last few days, and
// one step further back until a year of petitions is held.

const FEED = 'https://www.thegazette.co.uk/insolvency/notice/data.json'
const PETITION = '2450'
const USER_AGENT = 'Hobwell/1.0 (+https://hobwell.co.uk; mailto:hello@hobwell.co.uk)'
const DAY = 86_400_000
const KEEP_DAYS = 365
const NUMBER = /Company\s+Number[:\s]*([A-Z]{2}\d{6}|\d{8})/i

type Entry = { id?: string; title?: string; published?: string; content?: string; 'f:notice-code'?: string; category?: { '@term'?: string } }

const iso = (d: Date) => d.toISOString().slice(0, 10)

async function fetchPetitions(from: Date, to: Date) {
  const url = `${FEED}?categorycode-all=all&noticetypes=${PETITION}&start-publish-date=${iso(from)}&end-publish-date=${iso(to)}&results-page-size=100`
  const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`Gazette ${res.status}`)
  const entries = ((await res.json()) as { entry?: Entry[] | Entry }).entry ?? []
  return (Array.isArray(entries) ? entries : [entries]).flatMap(e => {
    const number = NUMBER.exec(e.content ?? '')?.[1]?.toUpperCase()
    const id = e.id?.split('/').pop()
    if (!number || !id || !e.published || e['f:notice-code'] !== PETITION) return []
    return [{ id, companyNumber: number, companyName: (e.title ?? '').replace(/\/n/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160), noticeCode: PETITION, category: e.category?.['@term'] ?? 'Petitions to Wind Up (Companies)', publishedAt: new Date(e.published) }]
  })
}

/** The nightly sync. Returns what it added, and tells staff about any business on Hobwell a new petition names. */
export async function syncGazette() {
  const now = new Date()
  const recent = await fetchPetitions(new Date(now.getTime() - 4 * DAY), now)
  // One step further back each night (two weeks at a time) until a year is held.
  const [{ oldest } = { oldest: null }] = await db.select({ oldest: min(gazetteNotice.publishedAt) }).from(gazetteNotice)
  const backTo = oldest ? new Date(oldest) : new Date(now.getTime() - 4 * DAY)
  const older = backTo.getTime() > now.getTime() - KEEP_DAYS * DAY ? await (async () => {
    await new Promise(resolve => setTimeout(resolve, 2_500))
    return fetchPetitions(new Date(backTo.getTime() - 14 * DAY), backTo)
  })().catch(() => []) : []
  const rows = [...recent, ...older]
  const added = rows.length ? await db.insert(gazetteNotice).values(rows).onConflictDoNothing().returning({ id: gazetteNotice.id, companyNumber: gazetteNotice.companyNumber, companyName: gazetteNotice.companyName, publishedAt: gazetteNotice.publishedAt }) : []
  await db.delete(gazetteNotice).where(sql`${gazetteNotice.publishedAt} < now() - interval '400 days'`)

  // A new petition against a business on Hobwell: staff look at it. Petitions are often paid off or dismissed, so
  // it doesn't pause the business by itself; the register's own status does that (lib/company-watch.ts).
  const fresh = added.filter(a => a.publishedAt.getTime() > now.getTime() - 7 * DAY)
  if (fresh.length) {
    const ours = await db.select({ number: tradeAccount.companyNumber, name: tradeAccount.businessName }).from(tradeAccount).where(inArray(tradeAccount.companyNumber, fresh.map(f => f.companyNumber)))
    const staff = (process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim()).filter(Boolean)
    for (const o of ours) {
      const notice = fresh.find(f => f.companyNumber === o.number)!
      for (const to of staff)
        await sendEmail({
          to,
          subject: `Gazette: winding-up petition against ${o.name}`,
          text: `A petition to wind up ${notice.companyName} (company ${o.number}), a business on Hobwell, was published in The Gazette on ${iso(notice.publishedAt)}.\n\nNotice: https://www.thegazette.co.uk/notice/${notice.id}\nCompany check: https://hobwell.co.uk/check/${o.number}\n\nPetitions are often paid off or dismissed. Hobwell pauses the business automatically only if Companies House shows it in insolvency. Consider contacting the business and any customer with a job in progress.`,
        }).catch(() => false)
    }
  }
  return { fetched: rows.length, added: added.length }
}

/** The newest petition against a company in the last year, or null. Fails soft. */
export async function latestPetition(number: string) {
  try {
    const [row] = await db
      .select({ id: gazetteNotice.id, publishedAt: gazetteNotice.publishedAt })
      .from(gazetteNotice)
      .where(and(eq(gazetteNotice.companyNumber, number), gte(gazetteNotice.publishedAt, new Date(Date.now() - KEEP_DAYS * DAY))))
      .orderBy(desc(gazetteNotice.publishedAt))
      .limit(1)
    return row ? { id: row.id, published: iso(row.publishedAt), url: `https://www.thegazette.co.uk/notice/${row.id}` } : null
  } catch {
    return null
  }
}
