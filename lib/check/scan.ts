import type { Report } from './report'

export type ScanResult = 'clear' | 'ask' | 'serious' | 'none'
export type ScanItem = { label: string; result: ScanResult; note: string }

export function scan(r: Report): ScanItem[] {
  const p = r.profile
  const has = (id: string) => r.signals.some(s => s.id === id)
  const ageDays = p.date_of_creation ? (Date.now() - new Date(`${p.date_of_creation}T00:00:00Z`).getTime()) / 86_400_000 : null
  const years = ageDays === null ? null : Math.floor(ageDays / 365.25)

  return [
    p.company_status === 'active'
      ? { label: 'Active on the register', result: 'clear', note: 'Trading and listed as active' }
      : { label: 'Active on the register', result: 'serious', note: 'Not listed as active' },
    p.accounts?.overdue
      ? { label: 'Accounts filed on time', result: 'ask', note: 'Accounts are overdue' }
      : p.accounts?.last_accounts?.made_up_to
        ? { label: 'Accounts filed on time', result: 'clear', note: 'Latest accounts are in' }
        : { label: 'Accounts filed on time', result: 'none', note: 'None due yet' },
    p.confirmation_statement?.overdue
      ? { label: 'Yearly statement on time', result: 'ask', note: 'Confirmation statement overdue' }
      : p.confirmation_statement?.last_made_up_to
        ? { label: 'Yearly statement on time', result: 'clear', note: 'Confirmation statement filed' }
        : { label: 'Yearly statement on time', result: 'none', note: 'None due yet' },
    p.has_insolvency_history || p.has_been_liquidated
      ? { label: 'No insolvency history', result: 'serious', note: 'Has been through insolvency' }
      : { label: 'No insolvency history', result: 'clear', note: 'Never been insolvent' },
    has('strike-off')
      ? { label: 'Not facing strike-off', result: 'serious', note: 'Strike-off has been proposed' }
      : { label: 'Not facing strike-off', result: 'clear', note: 'No strike-off action' },
    has('undeliverable') || has('disputed')
      ? { label: 'A working official address', result: 'serious', note: has('disputed') ? 'Address is disputed' : 'Post is being returned' }
      : { label: 'A working official address', result: 'clear', note: 'Registered office receives post' },
    has('churn')
      ? { label: 'Steady leadership', result: 'ask', note: 'Several director changes this year' }
      : { label: 'Steady leadership', result: 'clear', note: 'No unusual director changes' },
    has('disq')
      ? { label: 'Directors not disqualified', result: 'ask', note: 'A name matches the banned list' }
      : { label: 'Directors not disqualified', result: 'clear', note: 'No match on the banned list' },
    // A closed company isn't trading, whatever its age; the row above already says so, so this one is left out.
    p.company_status !== 'active'
      ? { label: 'Trading for 2 years or more', result: 'none', note: 'Not trading now' }
      : years === null
      ? { label: 'Trading for 2 years or more', result: 'none', note: 'Start date unknown' }
      : years >= 2
        ? { label: 'Trading for 2 years or more', result: 'clear', note: `${years} years so far` }
        : { label: 'Trading for 2 years or more', result: 'ask', note: years < 1 ? 'Less than a year old' : '1 year so far' },
    r.payment?.avgDays == null
      ? { label: 'Pays suppliers within 60 days', result: 'none', note: 'Only large firms have to report' }
      : has('pays-late')
        ? { label: 'Pays suppliers within 60 days', result: 'ask', note: `${r.payment.avgDays} days on average` }
        : { label: 'Pays suppliers within 60 days', result: 'clear', note: `${r.payment.avgDays} days on average` },
  ]
}
