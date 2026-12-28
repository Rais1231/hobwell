import 'server-only'
import { promises as dns } from 'node:dns'
import { inArray } from 'drizzle-orm'
import { siteContact } from '@/lib/check/site-lookup'
import { db } from '@/lib/db'
import { companySite } from '@/lib/db/schema'
import { postcardCandidates } from '@/lib/postcards'

// The day a new trade company's website goes live. Companies registered in Hobwell's towns in the last four weeks
// (the postcard list, lib/postcards.ts) get a few likely web addresses guessed from their name. An address that exists
// in DNS is looked up in certificate transparency (Cert Spotter: every HTTPS certificate is publicly logged when it's
// issued, often before search engines find the site), and the site is kept only if its own pages show the company's
// number, which UK law requires: so a parked domain or another firm with a similar name never counts.
//
// Public data only (company names, DNS, CT logs, the business's own website), a handful of requests per company,
// and nothing is sent to anyone: staff see the site and its published business email next to the postcard.

const CT = 'https://api.certspotter.com/v1/issuances'
const PER_RUN = 15
const RECHECK_DAYS = 7
const UA = 'Hobwell/1.0 (+https://hobwell.co.uk; mailto:hello@hobwell.co.uk)'

/** Likely addresses for a company name: "J Smith Plumbing & Heating Ltd" → jsmithplumbingandheating.co.uk, … */
export function domainGuesses(name: string) {
  const base = name
    .toLowerCase()
    .replace(/\b(ltd|limited|llp|plc|uk)\b\.?/g, ' ')
    .replace(/['’.]/g, '')
    .trim()
  const words = base.replace(/&/g, ' and ').split(/[^a-z0-9]+/).filter(Boolean)
  const noAnd = words.filter(w => w !== 'and')
  if (!words.length) return []
  const stems = [...new Set([words.join(''), noAnd.join(''), noAnd.join('-')])].filter(s => s.length >= 4 && s.length <= 50)
  return stems.flatMap(s => [`${s}.co.uk`, `${s}.com`, `${s}.uk`]).slice(0, 8)
}

async function exists(domain: string) {
  // One lookup at a time, each started only when needed and with its failure handled, so a lookup still running
  // when an earlier one answers can never fail unhandled.
  const lookups = [() => dns.resolve4(domain), () => dns.resolveCname(`www.${domain}`), () => dns.resolve4(`www.${domain}`)]
  for (const lookup of lookups) {
    const answer = lookup().then(r => r.length > 0).catch(() => false)
    const ok = await Promise.race([answer, new Promise<boolean>(resolve => setTimeout(() => resolve(false), 3000))])
    if (ok) return true
  }
  return false
}

/** When the domain's current HTTPS certificate was first logged, or null when it has none. */
export async function certSince(domain: string) {
  const res = await fetch(`${CT}?domain=${encodeURIComponent(domain)}&include_subdomains=true`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10_000) }).catch(() => null)
  if (!res?.ok) return null
  const list = (await res.json().catch(() => [])) as { not_before?: string }[]
  const dates = list.map(i => i.not_before).filter((d): d is string => Boolean(d)).sort()
  return dates[0]?.slice(0, 10) ?? null
}

export async function findSite(number: string, name: string) {
  for (const domain of domainGuesses(name)) {
    if (!(await exists(domain))) continue
    const contact = await siteContact(`https://${domain}`, number).catch(() => null)
    if (contact?.ok && contact.confirmed) return { domain, certSince: await certSince(domain), emails: contact.emails }
  }
  return null
}

/** Daily: look for websites of the newest trade companies not yet looked at (or not for a week). */
export async function runNewSites() {
  const candidates = (await postcardCandidates()).filter(c => !c.joined)
  if (!candidates.length) return { checked: 0, found: 0 }
  const seen = await db.select({ number: companySite.companyNumber, at: companySite.checkedAt, confirmed: companySite.confirmed }).from(companySite).where(inArray(companySite.companyNumber, candidates.map(c => c.number)))
  const last = new Map(seen.map(s => [s.number, s]))
  const due = candidates.filter(c => !last.get(c.number)?.confirmed && (last.get(c.number)?.at.getTime() ?? 0) < Date.now() - RECHECK_DAYS * 86_400_000).slice(0, PER_RUN)
  let found = 0
  for (const c of due) {
    const site = await findSite(c.number, c.name).catch(() => null)
    if (site) found++
    const row = { domain: site?.domain ?? null, certSince: site?.certSince ?? null, confirmed: Boolean(site), emails: site?.emails ?? [], checkedAt: new Date() }
    await db.insert(companySite).values({ companyNumber: c.number, ...row }).onConflictDoUpdate({ target: companySite.companyNumber, set: row })
  }
  return { checked: due.length, found }
}

/** For the postcard list: each company's confirmed website and business email, if found. */
export async function sitesFor(numbers: string[]) {
  if (!numbers.length) return new Map<string, { domain: string; certSince: string | null; emails: string[] }>()
  const rows = await db.select().from(companySite).where(inArray(companySite.companyNumber, numbers)).catch(() => [])
  return new Map(rows.filter(r => r.confirmed && r.domain).map(r => [r.companyNumber, { domain: r.domain!, certSince: r.certSince, emails: r.emails }]))
}
