// The Hobwell standard: the five things every listed business meets, shown on /join, on each public record
// (/r/<id>) and on /rules#standard. Each item is a rule the site already enforces, not a promise, so keep the
// "how" wording true to the code: matching (lib/matching.ts), credential expiry, the daily Companies House
// re-check, blind quotes with contact details removed, and customer sign-offs (lib/signoffs.ts).
// public/hobwell/rules.html repeats this text as static HTML; change both together.

export type StandardItem = { id: string; icon: string; title: string; rule: string; how: string; companiesOnly?: boolean }

export const STANDARD: StandardItem[] = [
  {
    id: 'checked',
    icon: 'shield-check',
    title: 'Checked before any job',
    rule: 'Photo ID and public liability insurance, confirmed with the insurer.',
    how: 'A person at Hobwell does it. No job is sent until both pass.',
  },
  {
    id: 'qualified',
    icon: 'badge-check',
    title: 'Qualified for the work',
    rule: 'Gas Safe, NICEIC or NAPIT, OFTEC, HETAS or F-Gas wherever the job needs it, kept in date.',
    how: 'The day a check expires, jobs that need it stop until it’s renewed.',
  },
  {
    id: 'company',
    icon: 'building-2',
    title: 'A clean company record',
    rule: 'Limited companies in good standing at Companies House.',
    how: 'Re-checked every day. Liquidation, strike-off or insolvency stops new jobs at once.',
    companiesOnly: true,
  },
  {
    id: 'fair',
    icon: 'scale',
    title: 'Fair, written quotes',
    rule: 'Quotes are written, compared side by side without names, and nobody can pay to be first.',
    how: 'Contact details are removed from quotes until the customer chooses.',
  },
  {
    id: 'record',
    icon: 'file-check',
    title: 'A record customers write',
    rule: 'Only jobs the customer signs off from their own email count, and problems are put right on the record.',
    how: 'Each problem and its fix stay dated on the record for good.',
  },
]

/** The items that apply to a business: sole traders have no company record to keep clean. */
export const standardFor = (isCompany: boolean) => STANDARD.filter(item => isCompany || !item.companiesOnly)
