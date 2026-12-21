import 'server-only'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// /tools/late-payment-interest: statutory interest and fixed compensation a business can claim on a late payment
// from another business, under the Late Payment of Commercial Debts (Interest) Act 1998 (gov.uk guidance).
// The Bank of England reference rate comes from /api/base-rate (lib/base-rate.ts), so it's never out of date.

const field = 'w-full rounded-xl border border-[#EADFC6] bg-[#FFFFFF] px-3.5 py-3 text-[15px] outline-none focus:border-[#E9A23B] focus:ring-4 focus:ring-[#EADFC6]/60'
const choice = (value: string, label: string, checked = false) =>
  `<label class="flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-[#EADFC6] bg-[#FFFFFF] px-5 text-sm text-[#1E4A3E] transition hover:border-[#E9A23B] has-[:checked]:border-[#1E4A3E] has-[:checked]:bg-[#1E4A3E] has-[:checked]:text-[#FFFFFF] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#EADFC6]"><input type="radio" name="lp-mode" value="${value}" class="sr-only"${checked ? ' checked' : ''}>${label}</label>`

export function latePaymentBody() {
  return `
        ${header('Free tool · UK businesses', 'Late payment interest calculator', 'Work out the statutory interest and fixed compensation you can claim when another business pays you late, using the Bank of England rate the law says applies. Free, no account needed.')}
        <form id="lp-form" class="flex flex-col gap-6" novalidate>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">Amount owed (£)<input id="lp-amount" type="number" inputmode="decimal" min="1" step="0.01" required placeholder="1,200" class="${field}"></label>
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">Interest up to<input id="lp-until" type="date" required class="${field}"><span class="text-xs">Today, or the day they paid.</span></label>
          </div>
          <fieldset class="flex flex-col gap-3">
            <legend class="text-sm text-[#5C6B65]">Did you agree a payment date?</legend>
            <div class="flex flex-wrap gap-2">${choice('agreed', 'Yes, we agreed one', true)}${choice('none', 'No date was agreed')}</div>
          </fieldset>
          <label id="lp-due-wrap" class="flex flex-col gap-1.5 text-sm text-[#5C6B65] sm:max-w-xs">The agreed payment date<input id="lp-due" type="date" class="${field}"></label>
          <label id="lp-invoice-wrap" hidden="" class="flex flex-col gap-1.5 text-sm text-[#5C6B65] sm:max-w-xs">When they got the invoice, or you finished the work if that was later<input id="lp-invoice" type="date" class="${field}"><span class="text-xs">With no agreed date, payment is late 30 days after this.</span></label>
          <div class="flex flex-wrap items-center gap-3">
            <button type="submit" class="${button}">${icon('calculator', 16)}Work it out</button>
            <p id="lp-status" role="status" class="text-sm text-[#5C6B65]"></p>
          </div>
        </form>

        <section id="lp-result" hidden="" aria-live="polite" aria-labelledby="lp-result-title" class="flex flex-col gap-5 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-7">
          <h2 id="lp-result-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em]"></h2>
          <dl id="lp-rows" class="flex flex-col divide-y divide-[#EADFC6] border-y border-[#EADFC6]"></dl>
          <div class="flex flex-col gap-2">
            <label for="lp-letter" class="text-sm text-[#5C6B65]">For your reminder email or new invoice</label>
            <textarea id="lp-letter" readonly rows="5" class="w-full resize-none rounded-xl border border-[#EADFC6] bg-[#FFF9EE] px-3.5 py-3 text-[15px] leading-relaxed text-[#1E4A3E] outline-none focus:border-[#E9A23B]"></textarea>
            <button type="button" id="lp-copy" class="${quiet}">${icon('copy', 16)}Copy</button>
          </div>
        </section>

        <aside class="flex flex-col gap-3 rounded-2xl bg-[#FBF1DE] p-5 text-sm leading-relaxed text-[#5C6B65] sm:p-6">
          <p><span class="text-[#1E4A3E]">For payments between businesses, not legal advice.</span> Under the Late Payment of Commercial Debts (Interest) Act 1998 you can charge 8% a year plus the Bank of England reference rate: the base rate on 31 December or 30 June before the payment became late, fixed for that debt. You can also charge a one-off fixed sum per invoice for recovery costs: £40 up to £999.99, £70 up to £9,999.99, and £100 from £10,000. It doesn’t apply to sales to consumers, or if your contract sets its own interest rate.</p>
          <p>Send a new invoice if you add interest. More on <a href="https://www.gov.uk/late-commercial-payments-interest-debt-recovery" rel="noopener" class="${link}">gov.uk</a>. The rate is read from the <a href="https://www.bankofengland.co.uk/boeapps/database/Bank-Rate.asp" rel="noopener" class="${link}">Bank of England’s published Bank Rate history</a>.</p>
          <p class="border-t border-[#EADFC6] pt-3">Tradesperson? Hobwell gives you free quote links and invoices, with no lead fees. <a href="/join" class="${link}">See how it works</a>.</p>
        </aside>

        <script>
          (() => {
            const $ = id => document.getElementById(id);
            const DAY = 86400000;
            const iso = d => d.toISOString().slice(0, 10);
            const long = s => new Date(s + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
            const money = n => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            const addDays = (s, n) => iso(new Date(Date.parse(s + 'T00:00:00Z') + n * DAY));
            $('lp-until').value = iso(new Date());
            const mode = () => document.querySelector('input[name="lp-mode"]:checked').value;
            document.querySelectorAll('input[name="lp-mode"]').forEach(r => r.addEventListener('change', () => {
              $('lp-due-wrap').hidden = mode() !== 'agreed';
              $('lp-invoice-wrap').hidden = mode() !== 'none';
            }));
            const compensation = amount => (amount < 1000 ? 40 : amount < 10000 ? 70 : 100);
            const row = (label, value, strong) => '<div class="flex items-baseline justify-between gap-4 py-2.5 ' + (strong ? 'text-[#1E4A3E]' : 'text-[#5C6B65]') + '"><dt>' + label + '</dt><dd class="tabular-nums text-right ' + (strong ? 'text-lg' : '') + '">' + value + '</dd></div>';

            $('lp-form').addEventListener('submit', async event => {
              event.preventDefault();
              const status = $('lp-status');
              const amount = Number($('lp-amount').value);
              const until = $('lp-until').value;
              const due = mode() === 'agreed' ? $('lp-due').value : ($('lp-invoice').value ? addDays($('lp-invoice').value, 30) : '');
              if (!(amount > 0)) { status.textContent = 'Enter the amount you’re owed.'; $('lp-amount').focus(); return; }
              if (!due) { status.textContent = mode() === 'agreed' ? 'Enter the agreed payment date.' : 'Enter when they got the invoice or you finished the work.'; return; }
              if (!until) { status.textContent = 'Enter today’s date, or the day they paid.'; return; }
              const days = Math.round((Date.parse(until + 'T00:00:00Z') - Date.parse(due + 'T00:00:00Z')) / DAY);
              if (days <= 0) { $('lp-result').hidden = true; status.textContent = 'That payment isn’t late yet: it was due on ' + long(due) + '.'; return; }
              const overdueFrom = addDays(due, 1);
              status.textContent = 'Checking the Bank of England rate…';
              let ref;
              try {
                const res = await fetch('/api/base-rate?overdue=' + overdueFrom);
                ref = await res.json();
                if (!res.ok) throw new Error();
              } catch { status.textContent = 'We couldn’t reach the Bank of England rate just now. Please try again in a minute.'; return; }
              status.textContent = '';
              const rate = 8 + ref.rate;
              const daily = amount * rate / 100 / 365;
              const interest = Math.round(daily * days * 100) / 100;
              const fixed = compensation(amount);
              $('lp-result-title').textContent = days + ' day' + (days === 1 ? '' : 's') + ' late: you can claim ' + money(interest + fixed);
              $('lp-rows').innerHTML = [
                row('Payment was due', long(due)),
                row('Interest rate', rate.toFixed(2).replace(/\\.00$/, '') + '% a year (8% plus the ' + ref.rate + '% reference rate on ' + long(ref.referenceDate) + ')'),
                row('Interest per day', money(daily)),
                row('Interest for ' + days + ' days', money(interest)),
                row('Fixed compensation', money(fixed)),
                row('Total you can claim', money(interest + fixed), true),
                row('Plus the amount owed', money(amount)),
              ].join('');
              $('lp-letter').value = 'Our invoice for ' + money(amount) + ' was due for payment on ' + long(due) + ' and remains unpaid. Under the Late Payment of Commercial Debts (Interest) Act 1998, we are entitled to statutory interest at ' + rate.toFixed(2).replace(/\\.00$/, '') + '% a year (8% plus the Bank of England reference rate of ' + ref.rate + '%), which is ' + money(daily) + ' a day and ' + money(interest) + ' up to ' + long(until) + ', plus fixed compensation of ' + money(fixed) + '. Please pay ' + money(amount + interest + fixed) + ' in total.';
              $('lp-result').hidden = false;
              $('lp-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
              if (window.va) window.va('event', { name: 'late_payment_calculated', days: Math.min(days, 365) });
            });
            $('lp-copy').addEventListener('click', async () => {
              await navigator.clipboard?.writeText($('lp-letter').value).catch(() => {});
              $('lp-copy').lastChild.textContent = 'Copied';
              setTimeout(() => { $('lp-copy').lastChild.textContent = 'Copy'; }, 1500);
            });
          })();
        </script>`
}
