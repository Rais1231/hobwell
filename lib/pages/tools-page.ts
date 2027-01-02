import { shellPage } from '@/lib/pages/shell'

// The tools hub, built from scratch (docs/homepage-redesign/SITE-MAP.md, runs/2026-12-31-tools-hub.md). Only the
// tools that serve "check a builder before you pay" are kept (6, plus the doorstep report); the rest redirect.
// Grouped by the homeowner's moment, not by tool type (G-034 hub pages; 29-our-business.md "what homeowners are
// told to do"). Each line says what you get (Y-018), read from the tool itself.

const GROUPS: { title: string; tools: [string, string, string][] }[] = [
  {
    title: 'Before you hire',
    tools: [
      ['/check', 'Check a builder', 'See if their company is trading, files its accounts on time, and if a director has been banned.'],
      ['/check/companies', 'Local companies A to Z', 'Browse active local building and trade companies, by town and trade. Open any to see its check.'],
      ['/tools/building-regs', 'Do I need Building Regulations approval?', 'Find out if your job needs approval, a Gas Safe engineer or a registered electrician.'],
      ['/tools/listed-building-check', 'Planning restrictions on my home', 'Check your postcode against official registers, such as listed buildings and conservation areas.'],
    ],
  },
  {
    title: 'Before you pay',
    tools: [
      ['/tools/quote-analyser', 'Check a quote', 'See what’s clear, what’s missing and what to ask. Your quote stays in your browser.'],
      ['/cost', 'Typical prices', 'UK price ranges for common jobs, from a dripping tap to a new boiler.'],
      ['/tools/builder-contract', 'Write a simple agreement', 'Put the work, price, deposit and dates in writing, ready to print.'],
      ['/tools/company-watch', 'Watch a company', 'Get an email if the company’s official record changes, such as late accounts or closing down.'],
    ],
  },
  {
    title: 'If something goes wrong',
    tools: [
      ['/tools/complaint-letter', 'Write a complaint letter', 'A firm letter about poor or unfinished work, using your consumer rights.'],
      ['/doorstep', 'Report a doorstep caller', 'Report a pushy caller anonymously and see what to do next.'],
    ],
  },
]

export function toolsHubPage() {
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Free tools</h1>
            <p class="lead">For each step of hiring a builder. No account needed.</p>
          </div>
          ${GROUPS.map((g, i) => `<section class="stack gap-2" aria-labelledby="t${i}"><h2 id="t${i}" class="h3">${g.title}</h2><ul class="tool-list">${g.tools.map(([href, name, what]) => `<li><a class="link" href="${href}">${name}</a><p class="small">${what}</p></li>`).join('')}</ul></section>`).join('')}
        </div>
      </div>
    </section>`
  return shellPage({
    title: 'Free tools for hiring a builder | Hobwell',
    description: 'Free tools for each step of hiring a builder: check the company, check the quote, put it in writing, and what to do if it goes wrong.',
    path: '/tools',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Free tools' }],
    body,
  })
}
