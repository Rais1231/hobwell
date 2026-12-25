import 'server-only'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'

// Live numbers for the homepage. Each one is shown only once it reaches SHOW_FROM, so the page never shows a
// zero, and never an invented or rounded-up figure. Hobwell's own accounts (any address on a staff email domain,
// from HOBWELL_STAFF_EMAILS) are left out, so test accounts never count.
//   - checked trades: businesses with a verified, unexpired photo ID check and public liability insurance
//   - jobs matched: live-mode match fees that went through (customers choosing a trade), founding ones included
//   - done as quoted: quotes and signed-off jobs the customer confirmed from their own inbox

export const SHOW_FROM = 10

const staffDomains = () => [...new Set((process.env.HOBWELL_STAFF_EMAILS ?? '').split(',').map(e => e.trim().toLowerCase().split('@')[1]).filter((d): d is string => Boolean(d)))]

const rows = (result: unknown) => (Array.isArray(result) ? result : ((result as { rows?: unknown[] }).rows ?? [])) as Record<string, unknown>[]

export async function liveNumbers() {
  const domains = staffDomains()
  // No staff domain configured means test accounts can't be told apart, so show nothing rather than risk counting them.
  if (!domains.length) return []
  const domainList = sql.join(domains.map(d => sql`${d}`), sql`, `)
  const notStaff = (userColumn: ReturnType<typeof sql.raw>) => sql`not exists (select 1 from "user" u where u.id = ${userColumn} and lower(split_part(u.email, '@', 2)) in (${domainList}))`

  const [checked, matched, kept] = await Promise.all([
    db.execute(sql`
      select count(*)::int as n from trade_account t
      where ${notStaff(sql.raw('t."userId"'))}
        and (select count(distinct c.type) from trade_credential c
             where c."userId" = t."userId" and c.type in ('identity', 'insurance') and c.status = 'verified'
               and (c.expires_on is null or c.expires_on >= current_date)) = 2`),
    db.execute(sql`
      select count(*)::int as n from match_fee f
      where f.livemode = true and f.status = 'succeeded' and ${notStaff(sql.raw('f."userId"'))}`),
    db.execute(sql`
      select (select count(*) from shared_quote q where q.status = 'confirmed' and ${notStaff(sql.raw('q.trade_user_id'))})::int
           + (select count(*) from job_signoff s where s.promise_kept = true and ${notStaff(sql.raw('s.trade_user_id'))})::int as n`),
  ])
  const count = (result: unknown) => Number(rows(result)[0]?.n ?? 0)
  return [
    { key: 'checked', label: 'trades with ID and insurance checked', value: count(checked) },
    { key: 'matched', label: 'jobs matched with a checked trade', value: count(matched) },
    { key: 'kept', label: 'jobs confirmed done as quoted, by the customer', value: count(kept) },
  ].filter(n => n.value >= SHOW_FROM)
}
