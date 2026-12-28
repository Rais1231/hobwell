import 'server-only'
import { promises as dns } from 'node:dns'

// Two public facts about a business's web or email domain:
//   - When it was registered (RDAP, the official replacement for WHOIS: each domain ending's own registry, found in
//     IANA's published list, e.g. Nominet for .uk and Verisign for .com). A website registered last week, next to "30 years’ experience", is worth a question.
//   - Its DMARC policy (a public DNS record): whether the domain tells mail servers to reject or quarantine email that
//     pretends to come from it. Without one, anyone can send email that appears to be from that address.

const cache = new Map<string, { at: number; value: string | null }>()
const DAY = 86_400_000
let registries: { at: number; byTld: Map<string, string> } | null = null

/** IANA's list of each domain ending's RDAP server, fetched at most daily. */
async function registryFor(tld: string) {
  if (!registries || registries.at < Date.now() - DAY) {
    const res = await fetch('https://data.iana.org/rdap/dns.json', { signal: AbortSignal.timeout(8000) }).catch(() => null)
    const data = res?.ok ? ((await res.json().catch(() => null)) as { services?: [string[], string[]][] } | null) : null
    if (data?.services) registries = { at: Date.now(), byTld: new Map(data.services.flatMap(([tlds, urls]) => tlds.map(t => [t, urls.find(u => u.startsWith('https')) ?? urls[0]] as [string, string]))) }
  }
  return registries?.byTld.get(tld) ?? null
}

export async function registeredOn(domain: string): Promise<string | null> {
  const d = domain.toLowerCase().replace(/^www\./, '')
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return null
  const hit = cache.get(d)
  if (hit && hit.at > Date.now() - DAY) return hit.value
  const base = /\.uk$/.test(d) ? 'https://rdap.nominet.uk/uk/' : await registryFor(d.split('.').pop()!)
  if (!base) return null
  const res = await fetch(`${base.replace(/\/?$/, '/')}domain/${d}`, { headers: { Accept: 'application/rdap+json' }, redirect: 'follow', signal: AbortSignal.timeout(8000) }).catch(() => null)
  const data = res?.ok ? ((await res.json().catch(() => null)) as { events?: { eventAction?: string; eventDate?: string }[] } | null) : null
  const value = data?.events?.find(e => e.eventAction === 'registration')?.eventDate?.slice(0, 10) ?? null
  if (res?.ok || res?.status === 404) cache.set(d, { at: Date.now(), value })
  if (cache.size > 2000) cache.clear()
  return value
}

export type Dmarc = 'reject' | 'quarantine' | 'none' | 'missing'

export async function dmarcPolicy(domain: string): Promise<Dmarc | null> {
  try {
    const records = await Promise.race([dns.resolveTxt(`_dmarc.${domain}`), new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000))])
    const record = records.map(r => r.join('')).find(t => /^v=DMARC1/i.test(t))
    const p = record ? /\bp=(reject|quarantine|none)\b/i.exec(record)?.[1]?.toLowerCase() : null
    return (p as Dmarc) ?? 'missing'
  } catch (error) {
    const code = (error as { code?: string }).code
    return code === 'ENOTFOUND' || code === 'ENODATA' ? 'missing' : null
  }
}

/** Whole days since a YYYY-MM-DD date. */
export const ageInDays = (iso: string) => Math.floor((Date.now() - new Date(`${iso}T00:00:00Z`).getTime()) / DAY)

/** A plain sentence about a recently registered domain, or null when it's not recent (or unknown). */
export function newDomainSentence(domain: string, registered: string | null) {
  if (!registered) return null
  const days = ageInDays(registered)
  if (days > 180) return null
  const when = days < 14 ? `${days} day${days === 1 ? '' : 's'} ago` : days < 60 ? `${Math.round(days / 7)} weeks ago` : `${Math.round(days / 30)} months ago`
  return `${domain} was only registered ${when} (${registered}). That’s normal for a new business, but not for one that says it’s been trading for years.`
}
