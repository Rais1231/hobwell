import type { CompanyProfile, DirectorHistory, Officer } from './companies-house'
import type { FilingRecord } from './filing-record'
import { STATUS_LABEL } from './labels'
import type { FoodRating, PaymentReport } from './sources'

export type Severity = 'serious' | 'ask' | 'good'
export type Band = 'serious' | 'ask' | 'new' | 'clear'

export type Signal = { id: string; severity: Severity; title: string; why: string; source: { label: string; href: string } }

export const BAND: Record<Band, { label: string; summary: string }> = {
  serious: {
    label: 'Serious warning signs',
    summary: 'The public record shows something that should stop you paying this company until you understand it.',
  },
  ask: {
    label: 'Ask questions first',
    summary: 'Nothing here proves a problem, but there are things a well-run business should be able to explain in a sentence.',
  },
  // A company under a year old with nothing else to ask about. "Ask questions first" read as a judgement of a
  // business whose only "problem" is being new, so it gets its own neutral reading.
  new: {
    label: 'New business: too early to tell',
    summary: 'Set up less than a year ago, so there’s no filing history yet, and nothing on the record suggests a problem. As with any new business, ask to see previous work and don’t pay the full price upfront.',
  },
  clear: {
    label: 'In good standing',
    summary: 'This company keeps up with its legal obligations. The record can’t show the quality of its work — but it’s a good sign of a business that does things properly.',
  },
}

export type CheckInput = {
  profile: CompanyProfile
  officers: Officer[]
  disqualifiedMatches: string[]
  /** The current directors' other companies (lib/check/companies-house.ts directorHistory). Null when unread. */
  history?: DirectorHistory | null
  payment: PaymentReport | null
  food: FoodRating[]
  today: Date
  officialUrl: string
  record?: FilingRecord
}

const DAY = 86_400_000
const ago = (iso: string | undefined, today: Date) => (iso ? (today.getTime() - new Date(`${iso}T00:00:00Z`).getTime()) / DAY : null)
const long = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const CLOSED = new Set(['dissolved', 'liquidation', 'receivership', 'administration', 'insolvency-proceedings', 'converted-closed', 'removed', 'closed'])

export function assess(input: CheckInput): { band: Band; signals: Signal[] } {
  const { profile: p, officers, disqualifiedMatches, payment, food, today, officialUrl } = input
  const record = { label: 'Companies House record', href: officialUrl }
  const filings = { label: 'Filing history', href: `${officialUrl}/filing-history` }
  const people = { label: 'People', href: `${officialUrl}/officers` }
  const s: Signal[] = []

  if (p.company_status && CLOSED.has(p.company_status)) {
    s.push({ id: 'status', severity: 'serious', title: `${STATUS_LABEL[p.company_status] ?? p.company_status.replace(/-/g, ' ')}${p.date_of_cessation ? ` since ${long(p.date_of_cessation)}` : ''}`, why: 'A company in this state can’t properly take on new work or stand behind a guarantee. If someone is trading under this name now, ask which company you’re actually paying.', source: record })
  }
  if (p.company_status_detail === 'active-proposal-to-strike-off') {
    s.push({ id: 'strike-off', severity: 'serious', title: 'Companies House has proposed striking it off', why: 'This usually happens when filings are badly overdue. The company could be removed from the register within months.', source: filings })
  }
  if (p.has_insolvency_history || p.has_been_liquidated) {
    s.push({ id: 'insolvency', severity: 'serious', title: 'Has an insolvency history', why: 'The company has been through formal insolvency. People who were owed money may not have been paid.', source: { label: 'Insolvency', href: `${officialUrl}/insolvency` } })
  }
  if (p.undeliverable_registered_office_address) {
    s.push({ id: 'undeliverable', severity: 'serious', title: 'Its official address doesn’t receive post', why: 'Companies House has been told post to the registered office is undeliverable. Legal letters and complaints may never reach anyone.', source: record })
  }
  if (p.registered_office_is_in_dispute) {
    s.push({ id: 'disputed', severity: 'serious', title: 'Its official address is disputed', why: 'Someone has told Companies House this company has no right to use its registered address. Worth confirming where they actually trade from.', source: record })
  }

  if (p.accounts?.overdue) {
    s.push({ id: 'accounts-overdue', severity: 'ask', title: `Accounts are overdue${p.accounts.next_due ? ` (were due ${long(p.accounts.next_due)})` : ''}`, why: 'Every company has to file accounts on time. Late ones can mean disorganisation, or money trouble they don’t want seen.', source: filings })
  }
  if (p.confirmation_statement?.overdue) {
    s.push({ id: 'cs-overdue', severity: 'ask', title: 'Confirmation statement is overdue', why: 'A once-a-year form confirming who runs the company. It takes ten minutes, so being late is worth asking about.', source: filings })
  }

  const age = ago(p.date_of_creation, today)
  if (age !== null && age < 365) {
    s.push({ id: 'new', severity: 'ask', title: (() => { const m = Math.round(age / 30.4); return m < 1 ? 'Set up less than a month ago' : `Set up ${m} month${m === 1 ? '' : 's'} ago` })(), why: 'Plenty of good businesses are new. But scams often use fresh companies, so ask for an address, previous work you can check, and never pay the full price upfront.', source: record })
  }

  const renamed = (p.previous_company_names ?? []).filter(n => (ago(n.ceased_on, today) ?? Infinity) < 365)
  if (renamed.length) {
    s.push({ id: 'renamed', severity: 'ask', title: `Changed its name in the last year (was “${renamed[0].name}”)`, why: 'Search the old name too. Rebrands are normal — but so is renaming to leave bad reviews behind.', source: { label: 'Previous names', href: officialUrl } })
  }

  const directorsOnly = officers.filter(o => /director/.test(o.officer_role))
  const changes = directorsOnly.filter(o => (ago(o.appointed_on, today) ?? Infinity) < 365 || (ago(o.resigned_on, today) ?? Infinity) < 365).length
  const boardSize = directorsOnly.filter(o => !o.resigned_on).length
  if (changes >= 3 && changes >= boardSize) {
    s.push({ id: 'churn', severity: 'ask', title: `${changes} director changes in the last 12 months`, why: 'More changes in a year than there are directors now. It can simply mean new owners — worth asking who runs the company today.', source: people })
  }

  if (disqualifiedMatches.length) {
    s.push({ id: 'disq', severity: 'ask', title: disqualifiedMatches.length === 1 ? 'A current director may match the disqualified directors list' : `${disqualifiedMatches.length} current directors may match the disqualified directors list`, why: 'Someone with the same full name and month and year of birth has been disqualified from running companies. It may well be a different person — compare the details on the official record before drawing any conclusion.', source: { label: 'Disqualified directors', href: 'https://find-and-update.company-information.service.gov.uk/search/disqualified-officers' } })
  }

  // Two or more of the directors' other companies failed owing money. One can happen to anyone; a pattern is a
  // known sign of companies being closed and restarted to leave debts behind. "Ask", never "serious": it's a
  // question for the business, not proof of anything.
  const failed = input.history?.failed ?? []
  if (failed.length >= 2) {
    const named = failed.slice(0, 3).map(f => `${f.name} (${STATUS_LABEL[f.status] ?? f.status})`).join(', ')
    s.push({
      id: 'linked-failures',
      severity: 'ask',
      title: `The directors are linked to ${failed.length} other companies that went into insolvency`,
      why: `On the official record: ${named}${failed.length > 3 ? ' and others' : ''}. A business can fail for honest reasons, but repeated failures are worth asking about. Don’t pay a large deposit upfront.`,
      source: people,
    })
  }

  if (payment) {
    const src = { label: 'Payment practices report', href: payment.url }
    if ((payment.avgDays ?? 0) > 60 || (payment.pctLate ?? 0) > 50) {
      s.push({ id: 'pays-late', severity: 'ask', title: `Pays suppliers slowly: ${payment.avgDays ?? '?'} days on average, ${payment.pctLate ?? '?'}% late`, why: 'This is the company’s own legal report. If you’re a supplier, agree short terms in writing and invoice promptly.', source: src })
    } else if ((payment.avgDays ?? 99) <= 30 && (payment.pctLate ?? 100) <= 20) {
      s.push({ id: 'pays-well', severity: 'good', title: `Pays suppliers promptly: ${payment.avgDays} days on average`, why: `Only ${payment.pctLate}% of invoices paid late, by its own legal report.`, source: src })
    }
  }

  const openDirectors = officers.filter(o => !o.resigned_on && /director/.test(o.officer_role))
  if (age !== null && age >= 5 * 365 && (!p.company_status || p.company_status === 'active')) {
    s.push({ id: 'established', severity: 'good', title: `Trading for ${Math.floor(age / 365)} years`, why: 'Still active and filing after five years or more.', source: record })
  }
  if (!p.accounts?.overdue && !p.confirmation_statement?.overdue && p.company_status === 'active' && p.accounts?.last_accounts?.made_up_to) {
    s.push({ id: 'up-to-date', severity: 'good', title: 'Filings are up to date', why: `Latest accounts made up to ${long(p.accounts.last_accounts.made_up_to)}, and nothing overdue.`, source: filings })
  }
  if (openDirectors.length > 0 && changes === 0 && openDirectors.every(o => (ago(o.appointed_on, today) ?? 0) >= 3 * 365)) {
    s.push({ id: 'stable', severity: 'good', title: 'Same directors for at least three years', why: 'The people accountable for the company haven’t changed recently.', source: people })
  }

  const rated = food.filter(f => /^[0-5]$/.test(f.rating))
  if (rated.length) {
    const low = rated.filter(f => Number(f.rating) <= 2)
    if (low.length) s.push({ id: 'food-low', severity: 'ask', title: `Food hygiene rating of ${low[0].rating} at ${low[0].name}`, why: 'A possible match by name. Ratings of 0–2 mean the council found improvement was needed.', source: { label: 'Food Standards Agency', href: low[0].url } })
    else s.push({ id: 'food-good', severity: 'good', title: `Food hygiene ratings of ${[...new Set(rated.map(f => f.rating))].join(' and ')}`, why: 'Possible matches by name, from council inspections.', source: { label: 'Food Standards Agency', href: rated[0].url } })
  }

  const active = !p.company_status || p.company_status === 'active'
  const kept = active ? s : s.filter(x => x.severity !== 'good')

  const asks = kept.filter(x => x.severity === 'ask')
  const band: Band = kept.some(x => x.severity === 'serious') ? 'serious' : asks.length && asks.every(x => x.id === 'new') ? 'new' : asks.length ? 'ask' : 'clear'
  const order: Record<Severity, number> = { serious: 0, ask: 1, good: 2 }
  return { band, signals: kept.sort((a, b) => order[a.severity] - order[b.severity]) }
}
