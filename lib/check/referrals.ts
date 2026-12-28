import 'server-only'
import { and, gte, inArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { checkReferral, tradeAccount } from '@/lib/db/schema'

// Which websites send homeowners to a company's Hobwell check: a trade linking to /check/<number> from its own site,
// its quote footer or a directory listing. A business that does that is quoting and wants to be seen as checked, so
// it's the best business to invite onto Hobwell. Only the referring site's name is kept. The visitor, the page they
// came from and their IP are never stored.

const IGNORED = /(^|\.)(hobwell\.co\.uk|vercel\.app|localhost|google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.[a-z.]+|ecosia\.org|baidu\.com|yandex\.[a-z.]+|facebook\.com|fb\.com|instagram\.com|t\.co|x\.com|twitter\.com|linkedin\.com|lnkd\.in|whatsapp\.com|wa\.me|tiktok\.com|youtube\.com|reddit\.com|pinterest\.[a-z.]+|outlook\.(live|office)\.com|mail\.[a-z.]+|gmail\.com|android-app|chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/i
const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/

export function referringHost(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw) return null
  const host = raw.toLowerCase().replace(/^www\./, '').slice(0, 100)
  if (!HOST.test(host) || IGNORED.test(host)) return null
  return host
}

export async function recordReferral(companyNumber: string, host: string) {
  try {
    await db
      .insert(checkReferral)
      .values({ day: new Date().toISOString().slice(0, 10), companyNumber, host, visits: 1 })
      .onConflictDoUpdate({ target: [checkReferral.day, checkReferral.companyNumber, checkReferral.host], set: { visits: sql`${checkReferral.visits} + 1` } })
  } catch (error) {
    console.warn('[referrals] not recorded:', error instanceof Error ? error.message : error)
  }
}

/** Staff view: companies whose check pages other websites sent visitors to, busiest first, and whether they're on Hobwell. */
export async function referralSummary(days = 30) {
  const from = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10)
  const rows = await db.select().from(checkReferral).where(gte(checkReferral.day, from)).limit(20000)
  const byCompany = new Map<string, { companyNumber: string; visits: number; hosts: Map<string, number> }>()
  for (const r of rows) {
    const c = byCompany.get(r.companyNumber) ?? { companyNumber: r.companyNumber, visits: 0, hosts: new Map() }
    c.visits += r.visits
    c.hosts.set(r.host, (c.hosts.get(r.host) ?? 0) + r.visits)
    byCompany.set(r.companyNumber, c)
  }
  const numbers = [...byCompany.keys()]
  const onHobwell = new Set(
    numbers.length
      ? (await db.select({ n: tradeAccount.companyNumber }).from(tradeAccount).where(and(inArray(tradeAccount.companyNumber, numbers.slice(0, 1000))))).map(r => r.n)
      : [],
  )
  const companies = [...byCompany.values()]
    .map(c => ({ companyNumber: c.companyNumber, visits: c.visits, onHobwell: onHobwell.has(c.companyNumber), sites: [...c.hosts].map(([host, visits]) => ({ host, visits })).sort((a, b) => b.visits - a.visits).slice(0, 5) }))
    .sort((a, b) => Number(a.onHobwell) - Number(b.onHobwell) || b.visits - a.visits)
    .slice(0, 100)
  return { days, companies }
}
