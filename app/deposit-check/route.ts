import { siteOrigin } from '@/lib/check/public-report'
import { htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'

// The deposit check receipt (lib/deposit-check.ts). The receipt travels after the # so it never reaches server logs;
// the page sends it to /api/deposit-check, which checks Hobwell's signature, and shows what it says.
export async function GET(req: Request) {
  const body = `
      <section class="pb-16 pt-6">
        <p class="text-xs uppercase tracking-widest text-[#465245]">Deposit check receipt</p>
        <h1 id="dc-title" class="mt-3 max-w-2xl text-balance text-3xl font-normal leading-tight tracking-tight sm:text-4xl">Checking this receipt…</h1>
        <div id="dc-body" class="mt-6 max-w-2xl" aria-live="polite"></div>
        <noscript><p class="mt-6 text-[15px] text-[#465245]">Turn on JavaScript to check this receipt.</p></noscript>
      </section>
      <script>
        (() => {
          const title = document.getElementById('dc-title'), box = document.getElementById('dc-body');
          const p = (text, cls) => { const el = document.createElement('p'); el.className = cls || 'mt-3 text-[15px] leading-relaxed text-[#465245]'; el.textContent = text; return el; };
          const fail = (heading, text) => { title.textContent = heading; box.replaceChildren(p(text)); };
          const receipt = decodeURIComponent(location.hash.slice(1));
          if (!receipt) return fail('Check bank details before you pay a deposit', 'Open the record of the business you’re paying on Hobwell, type in the sort code and account number from their quote or invoice, and if they match you’ll get a receipt here to keep.');
          fetch('/api/deposit-check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receipt }) })
            .then(res => res.json())
            .then(data => {
              if (!data.valid) return fail('This isn’t a genuine Hobwell receipt', 'Hobwell’s signature on it doesn’t check out, so it may have been changed. Don’t rely on it: check the bank details again on the business’s Hobwell record before you pay.');
              const s = data.receipt.credentialSubject, b = s.business;
              const when = new Date(s.checkedAt).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/London' });
              title.textContent = 'These bank details matched ' + b.name;
              const card = document.createElement('div');
              card.className = 'rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-6';
              const rows = [
                ['Business', b.name + (b.trade ? ' (' + b.trade + ')' : '')],
                ['Company', b.companyNumber ? b.companyNumber + (b.companyStatus ? ' · ' + b.companyStatus + ' on the day' : '') : 'Not a limited company'],
                ['Account checked', 'Sort code ' + s.account.sortCode + ', account ending ' + s.account.endsWith],
                ['Checked', when],
              ];
              const dl = document.createElement('dl');
              dl.className = 'flex flex-col gap-3 text-[15px]';
              for (const [k, v] of rows) {
                const row = document.createElement('div'); row.className = 'flex flex-col gap-0.5 sm:flex-row sm:gap-6';
                const dt = document.createElement('dt'); dt.className = 'w-40 shrink-0 text-[#465245]'; dt.textContent = k;
                const dd = document.createElement('dd'); dd.className = 'text-[#263E34]'; dd.textContent = v;
                row.append(dt, dd); dl.append(row);
              }
              card.append(dl);
              const record = document.createElement('a');
              record.href = b.hobwellRecord; record.textContent = 'See their Hobwell record';
              record.className = 'mt-5 inline-block text-[15px] text-[#244B3D] underline decoration-[#929E73] underline-offset-4';
              card.append(record);
              box.replaceChildren(
                card,
                p('Signed by Hobwell, so it can’t be changed without this page saying so. Keep this link with your quote: it shows you checked the account belonged to this business before you paid.'),
                p('It shows the details matched when they were checked. If you’re later asked to pay a different account, stop and check again.', 'mt-3 text-sm leading-relaxed text-[#465245]'),
              );
            })
            .catch(() => fail('We couldn’t check this receipt just now', 'Please try again in a minute.'));
        })();
      </script>`
  const template = await loadTemplate('town')
  return htmlResponse(renderPage(template, { title: 'Deposit check receipt — Hobwell', description: 'Proof that bank details matched the account Hobwell has checked for a business.', url: `${siteOrigin(req)}/deposit-check`, noindex: true }, body))
}
