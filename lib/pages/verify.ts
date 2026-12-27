import 'server-only'
import { escapeHtml, loadTemplate, renderPage } from '@/lib/page-template'
import { icon, link, quiet } from '@/lib/pages/micro-tools'
import { verifyUrl, type IssuedVerification } from '@/lib/verification'

// /verify/<id>: a live, signed verification of one listed business, for anyone about to hire or pay it.

const day = (iso: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : null)
const moment = (iso: string) => new Date(iso).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })

const chip = (ok: boolean, text: string) =>
  `<span class="inline-flex w-fit shrink-0 items-center self-start gap-1.5 rounded-full ${ok ? 'bg-[#F0F3E9] text-[#244B3D]' : 'bg-[#FAF0DF] text-[#7B2D22]'} px-2.5 py-1 text-xs">${icon(ok ? 'check' : 'alert-triangle', 12)}${escapeHtml(text)}</span>`

const row = (title: string, detail: string, status: string) =>
  `<li class="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"><div class="flex flex-col gap-1"><span class="text-[15px] text-[#263E34]">${title}</span><span class="text-sm leading-relaxed text-[#4E5B4C]">${detail}</span></div>${status}</li>`

export async function verifyPage(v: IssuedVerification) {
  const template = await loadTemplate('town')
  const s = v.credential.credentialSubject
  const c = s.company

  const companyRow =
    c.status === 'not-a-company'
      ? row('Companies House', 'Not a limited company (sole trader or partnership), so there’s no company record to check.', chip(true, 'Not applicable'))
      : row(
          `Companies House · <a href="${escapeHtml(c.source ?? '#')}" class="${link}" rel="noopener">${escapeHtml(c.number ?? '')}</a>`,
          escapeHtml([c.registerStatus ? `Register shows: ${c.registerStatus}` : null, c.checkedAt ? `read ${moment(c.checkedAt)}` : 'not read yet'].filter(Boolean).join(' · ')),
          chip(c.status === 'active', c.status === 'active' ? 'Active' : c.status === 'not-active' ? 'Not active' : 'Not checked yet'),
        )

  const checkRows = s.checks
    .map(check => {
      const detail = [check.scheme, check.checkedOn ? `Checked ${day(check.checkedOn)}` : null, check.expiresOn ? `${check.status === 'expired' ? 'ran out' : 'valid until'} ${day(check.expiresOn)}` : null, check.status === 'not-current' ? 'Not checked by Hobwell at the moment' : check.method]
        .filter(Boolean)
        .join(' · ')
      return row(escapeHtml(check.label), escapeHtml(detail), chip(check.status === 'current', check.status === 'current' ? 'Current' : check.status === 'expired' ? 'Expired' : 'Not current'))
    })
    .join('')

  const attention = [
    c.status === 'not-active' ? 'the company isn’t active on the Companies House register' : null,
    c.status === 'unknown' ? 'the company hasn’t been read from the register yet' : null,
    ...s.checks.filter(check => check.status !== 'current').map(check => `${check.label} is ${check.status === 'expired' ? 'out of date' : 'not current'}`),
  ].filter(Boolean)

  const banner = s.allCurrent
    ? `<p role="status" class="flex items-start gap-2 rounded-xl bg-[#F0F3E9] p-4 text-[15px] leading-relaxed text-[#244B3D]">${icon('badge-check', 18, 'mt-0.5 shrink-0')}<span><strong class="font-medium">Everything is current.</strong> As of ${escapeHtml(moment(v.credential.validFrom))}, the company is in good standing and every check below is in date.</span></p>`
    : `<p role="status" class="flex items-start gap-2 rounded-xl bg-[#FAF0DF] p-4 text-[15px] leading-relaxed text-[#5C4A2E]">${icon('alert-triangle', 18, 'mt-0.5 shrink-0')}<span><strong class="font-medium">Check before you pay.</strong> As of ${escapeHtml(moment(v.credential.validFrom))}: ${escapeHtml(attention.join('; '))}.</span></p>`

  const api = `/api/verify/v1/${encodeURIComponent(v.id)}`
  const body = `
    <div class="flex flex-col gap-8 py-10">
      <div>
        <p class="flex items-center gap-3 text-xs uppercase tracking-widest text-[#4E5B4C]"><span aria-hidden="true" class="h-px w-8 bg-[#929E73]"></span>Live verification</p>
        <h1 class="mt-4 max-w-3xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">${escapeHtml(s.name)}</h1>
        <p class="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-[#4E5B4C]">${s.trade ? `${escapeHtml(s.trade)} · ` : ''}Checked when you opened this page, and signed by Hobwell so it can be kept as a record. <a href="/r/${encodeURIComponent(v.id)}" class="${link}">See their full record</a>.</p>
      </div>

      ${banner}

      <section aria-labelledby="checks-title" class="rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-5 sm:p-7">
        <h2 id="checks-title" class="text-lg font-normal tracking-tight">What was checked</h2>
        <ul class="mt-2 divide-y divide-[#DDE2D5]">${companyRow}${checkRows}</ul>
        <div class="mt-5 flex flex-wrap gap-3">
          <a href="${api}?download=1" class="${quiet}">${icon('download', 16)}Download the signed statement</a>
        </div>
      </section>

      <section aria-labelledby="use-title" class="flex flex-col gap-3 rounded-2xl bg-[#F0F3E9] p-5 text-[15px] leading-relaxed text-[#4E5B4C] sm:p-6">
        <h2 id="use-title" class="text-lg font-normal tracking-tight text-[#263E34]">Letting agents, insurers and lenders</h2>
        <p>Check a business at the moment you release money, and keep the signed statement as evidence of what was true then. It’s free, needs no key, and is valid for 24 hours from issue.</p>
        <pre class="overflow-x-auto rounded-xl bg-[#1B3B30] p-4 text-[13px] leading-relaxed text-[#F0F3E9]"><code class="text-[#F0F3E9]">GET  https://hobwell.co.uk${escapeHtml(api)}
POST https://hobwell.co.uk/api/verify/v1   {"jws": "&lt;statement&gt;"}</code></pre>
        <details>
          <summary class="cursor-pointer text-[#244B3D]">Check the signature yourself</summary>
          <p class="mt-3">The statement is a W3C Verifiable Credential signed with Ed25519 as a compact JWS (<code class="text-[#263E34]">vc+jwt</code>), with the same public key as Hobwell’s work receipts: <a href="/.well-known/hobwell-keys.json" class="${link}">/.well-known/hobwell-keys.json</a>. It never includes policy or ID numbers, contact details or anything about customers. Gas Safe, NICEIC, NAPIT and similar registers have no public API, so the Hobwell team checks them against each register by hand and records the date.</p>
        </details>
      </section>
    </div>`

  return renderPage(
    template,
    { title: `${s.name}: live verification — Hobwell`, description: `Live, signed check of ${s.name}: Companies House status, insurance and registrations.`, url: verifyUrl(v.id), noindex: true },
    body,
  )
}
