import 'server-only'
import { normaliseNumber, searchCompanies } from '@/lib/check/companies-house'
import { niceName, publicReport, withRecord } from '@/lib/check/public-report'
import { buildReport } from '@/lib/check/report'
import { numbersIn } from '@/lib/check/site-lookup'
import { uncheckedClaims } from '@/lib/quote-claims'
import { checkFromParams, quoteJobs, type QuoteCheck } from '@/lib/quote-check'

// "Forward your quote to Hobwell" (app/api/inbound/quote): a homeowner forwards the email or PDF a business sent
// them, and gets the company check and a fair-price verdict back. This file only reads the text; the route decides
// whether to reply. Nothing from the quote is stored.

export const QUOTE_INBOX = () => (process.env.HOBWELL_QUOTE_INBOX?.trim().toLowerCase() || 'quote@check.hobwell.co.uk')

// Whether mail to the inbox can arrive: the webhook secret is set and the inbox's domain has an MX record. Checked
// at most hourly, so the address appears on the site by itself once DNS is set up, and never while it would bounce.
let ready: { at: number; value: Promise<boolean> } | null = null
export function quoteInboxReady() {
  if (!process.env.RESEND_WEBHOOK_SECRET) return Promise.resolve(false)
  if (!ready || Date.now() - ready.at > 3_600_000) {
    const domain = QUOTE_INBOX().split('@')[1] ?? ''
    ready = {
      at: Date.now(),
      value: import('node:dns/promises')
        .then(dns => dns.resolveMx(domain))
        .then(records => records.length > 0)
        .catch(() => false),
    }
  }
  return ready.value
}

const MAX_TEXT = 40_000

export function plainText(html: string) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&pound;/gi, '£')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+/g, ' ')
}

/** Text from a PDF quote. Null if it can't be read (scanned images have no text layer). */
export async function pdfText(bytes: Uint8Array): Promise<string | null> {
  try {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const pdf = await pdfjs.getDocument({ data: bytes, isEvalSupported: false, disableFontFace: true, useSystemFonts: false }).promise
    const pages: string[] = []
    for (let i = 1; i <= Math.min(pdf.numPages, 6); i++) {
      const content = await (await pdf.getPage(i)).getTextContent()
      pages.push(content.items.map(item => ('str' in item ? item.str : '')).join(' '))
    }
    await pdf.destroy()
    const text = pages.join('\n').trim()
    return text.length > 20 ? text : null
  } catch (error) {
    console.warn('[quote-inbox] PDF not readable:', error instanceof Error ? error.message : error)
    return null
  }
}

/** The quoted total: an amount labelled "total" if there is one, else the largest amount. */
export function quotedTotal(text: string) {
  const amounts = [...text.matchAll(/£\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{2}))?/g)].map(m => ({ value: Number(m[1].replace(/,/g, '')) + (m[2] ? Number(m[2]) / 100 : 0), at: m.index ?? 0 }))
  const valid = amounts.filter(a => a.value >= 20 && a.value <= 100_000)
  if (!valid.length) return null
  const labelled = valid.filter(a => /total|to pay|amount due|grand|inc\.? vat|including vat/i.test(text.slice(Math.max(0, a.at - 40), a.at)))
  return Math.round((labelled.length ? labelled[labelled.length - 1] : [...valid].sort((a, b) => b.value - a.value)[0]).value)
}

const NAME = /\b([A-Z][A-Za-z0-9&'’.\- ]{1,60}?\s(?:Ltd|LTD|Limited|LIMITED))\b/

async function findCompany(text: string): Promise<string | null> {
  const numbers = numbersIn(text)
  if (numbers.length) return numbers[0]
  const name = NAME.exec(text)?.[1]?.trim()
  if (!name) return null
  const search = await searchCompanies(name).catch(() => null)
  if (!search?.ok) return null
  const key = (s: string) => s.toLowerCase().replace(/\b(ltd|limited)\b/g, '').replace(/[^a-z0-9]/g, '')
  const hit = search.data.find(h => key(h.title) === key(name))
  return hit ? normaliseNumber(hit.company_number) : null
}

async function matchJob(text: string, price: number | null): Promise<QuoteCheck | null> {
  if (!price) return null
  const jobs = await quoteJobs()
  const words = new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3))
  const score = (name: string) => name.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3 && words.has(w)).length
  const best = [...jobs].sort((a, b) => score(b.name) - score(a.name))[0]
  if (!best || score(best.name) < 2) return null
  return checkFromParams(new URLSearchParams({ job: best.slug, price: String(price) }))
}

export type QuoteAnalysis = {
  company: null | { number: string; name: string; trading: boolean; label: string; summary: string; warnings: string[]; onHobwell: boolean }
  companyNotFound: boolean
  price: number | null
  check: QuoteCheck | null
  claims: string[]
  readable: boolean
  /** No text at all: usually a photo or a scanned PDF. Otherwise an unreadable email was just too short. */
  empty: boolean
}

export async function analyseQuote(rawText: string): Promise<QuoteAnalysis> {
  const text = rawText.slice(0, MAX_TEXT)
  const readable = text.replace(/\s+/g, ' ').trim().length > 30
  const number = readable ? await findCompany(text) : null
  let company: QuoteAnalysis['company'] = null
  if (number) {
    const result = await buildReport(number).catch(() => null)
    if (result?.ok) {
      const r = await withRecord(publicReport(number, result.report))
      company = { number, name: niceName(r.name), trading: r.trading, label: r.label, summary: r.summary, warnings: r.signals.filter(s => s.severity !== 'good').map(s => s.title).slice(0, 3), onHobwell: Boolean(r.hobwellRecord) }
    }
  }
  const price = readable ? quotedTotal(text) : null
  const check = await matchJob(text, price)
  // A business checked on Hobwell has had its registrations looked at; otherwise say which claims to check.
  const claims = company?.onHobwell ? [] : uncheckedClaims(text, new Set())
  return { company, companyNotFound: readable && !company, price, check, claims, readable, empty: !text.trim() }
}
