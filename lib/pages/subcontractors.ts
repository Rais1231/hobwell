import 'server-only'
import { loadTemplate, renderPage } from '@/lib/page-template'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// /subcontractors: for builders, developers and insurance repair firms who need a checked trade for a work package.
// It's the same brief, checks and fixed fee as for homeowners: Hobwell never becomes the contractor, takes no
// percentage, and the firm contracts with the trade directly (so CIS and its own checks stay with the firm).

const BRIEF = '/brief?utm_source=subcontractors&utm_medium=page'

const STEPS: [string, string][] = [
  ['Post the package', 'Say what the work is, where, and when you need someone. Photos and drawings help. It takes a couple of minutes.'],
  ['Up to three checked trades quote', 'Only businesses whose ID and insurance we’ve checked, and who cover the postcode, see it. Quotes arrive side by side, without names, until you choose.'],
  ['You choose and contract directly', 'You get the trade’s details and agree terms with them as you normally would. Hobwell doesn’t sit in the middle.'],
]

const CHECKS: [string, string][] = [
  ['Identity', 'A person at Hobwell checks photo ID matches the business owner.'],
  ['Public liability insurance', 'Confirmed with the insurer. The day it expires, they stop getting work that needs it.'],
  ['Registrations the work needs', 'Gas Safe, NICEIC/NAPIT, OFTEC, HETAS, F-Gas, waste carrier, TrustMark and MCS, checked against the official registers.'],
  ['Company record', 'Limited companies re-checked against Companies House every day: insolvency or strike-off stops new work at once.'],
]

export async function subcontractorsPage(origin: string) {
  const template = await loadTemplate('town')
  const steps = STEPS.map(([t, d], i) => `<li class="flex flex-col gap-2 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5"><span class="flex h-8 w-8 items-center justify-center rounded-full bg-[#244B3D] text-sm text-[#FFFFFF]">${i + 1}</span><span class="text-[15px] text-[#263E34]">${t}</span><span class="text-sm leading-relaxed text-[#4E5B4C]">${d}</span></li>`).join('')
  const checks = CHECKS.map(([t, d]) => `<li class="flex items-start gap-3 border-t border-[#DDE2D5] py-3 first:border-t-0">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span><span class="block text-[15px] text-[#263E34]">${t}</span><span class="block text-sm leading-relaxed text-[#4E5B4C]">${d}</span></span></li>`).join('')
  const body = `
      <div class="flex flex-col gap-10 py-10">
        ${header('For builders, developers and insurance repair firms', 'A checked subcontractor for your next package.', 'Short of a bricklayer, groundworker, electrician or plumber this week? Post the work package and up to three local trades whose ID, insurance and registrations we’ve checked will quote. Free for you, with no contract.')}
        <div class="flex flex-wrap gap-3">
          <a href="${BRIEF}" class="${button}">Post a work package${icon('arrow-right', 16)}</a>
          <a href="/check" class="${quiet}">${icon('building-2', 16)}Check a subcontractor you already use</a>
        </div>

        <section aria-labelledby="sub-how" class="flex flex-col gap-4">
          <h2 id="sub-how" class="text-lg font-normal tracking-tight">How it works</h2>
          <ol class="grid gap-3 sm:grid-cols-3">${steps}</ol>
        </section>

        <div class="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="sub-checks" class="flex flex-col gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-6">
            <h2 id="sub-checks" class="text-lg font-normal tracking-tight">What we check before anyone quotes</h2>
            <ul class="flex flex-col">${checks}</ul>
            <p class="text-sm text-[#4E5B4C]">The full rules are published: <a href="/rules#standard" class="${link}">the Hobwell standard</a>.</p>
          </section>
          <section aria-labelledby="sub-fair" class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5 sm:p-6">
            <h2 id="sub-fair" class="text-lg font-normal tracking-tight">What Hobwell is, and isn’t</h2>
            <ul class="flex flex-col gap-2 text-[15px] leading-relaxed text-[#263E34]">
              <li class="flex items-start gap-3">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span><b class="font-medium">Free for you.</b> The trade you choose pays one fixed match fee. We take no percentage of the job.</span></li>
              <li class="flex items-start gap-3">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span><b class="font-medium">Not your contractor.</b> You agree terms with the trade directly, so CIS, your own site checks and your payment terms stay as they are.</span></li>
              <li class="flex items-start gap-3">${icon('check', 16, 'mt-1 text-[#244B3D]')}<span><b class="font-medium">A live check to keep on file.</b> Any listed trade has a signed check you can open before they start or before you pay: <a href="/check" class="${link}">look one up</a>.</span></li>
            </ul>
          </section>
        </div>

        <section aria-labelledby="sub-cta" class="flex flex-col items-start gap-4 rounded-2xl bg-[#244B3D] p-6 text-[#EEF1DF] sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div class="flex flex-col gap-1"><h2 id="sub-cta" class="text-xl font-normal tracking-tight text-[#FFFFFF]">Need someone this week?</h2><p class="text-[15px]">Post the package now. Checked local trades who cover the postcode see it within a day.</p></div>
          <a href="${BRIEF}" class="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-[#FFFFFF] px-5 text-sm text-[#244B3D] transition hover:bg-[#F0F3E9]">Post a work package${icon('arrow-right', 16)}</a>
        </section>
      </div>`
  return renderPage(
    template,
    {
      title: 'Checked subcontractors for builders and repair firms — Hobwell',
      description: 'Post a work package and up to three local trades whose ID, insurance and registrations Hobwell has checked will quote. Free for builders, developers and insurance repair firms.',
      url: `${origin}/subcontractors`,
    },
    body,
  )
}
