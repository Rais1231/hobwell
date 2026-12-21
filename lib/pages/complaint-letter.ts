import 'server-only'
import { button, header, icon, link, quiet } from '@/lib/pages/micro-tools'

// /tools/complaint-letter: a firm, correct letter for the common disputes with a tradesperson, and one for a
// business chasing an unpaid invoice. Built in the browser from plain-English choices; nothing is sent or stored.
// Rights as set out by the Consumer Rights Act 2015 (services: s49 care and skill, s51 reasonable price, s52
// reasonable time, s55 repeat performance, s56 price reduction) and the Consumer Contracts Regulations 2013
// (14-day cancellation). Not legal advice; the page says so and links Citizens Advice.

const field = 'w-full rounded-xl border border-[#EADFC6] bg-[#FFFFFF] px-3.5 py-3 text-[15px] outline-none focus:border-[#E9A23B] focus:ring-4 focus:ring-[#EADFC6]/60'
const choice = (value: string, label: string, checked = false) =>
  `<label class="flex min-h-11 cursor-pointer items-center rounded-xl border border-[#EADFC6] bg-[#FFFFFF] px-4 py-2.5 text-sm text-[#1E4A3E] transition hover:border-[#E9A23B] has-[:checked]:border-[#1E4A3E] has-[:checked]:bg-[#1E4A3E] has-[:checked]:text-[#FFFFFF] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#EADFC6]"><input type="radio" name="cl-type" value="${value}" class="sr-only"${checked ? ' checked' : ''}>${label}</label>`

export function complaintLetterBody() {
  return `
        ${header('Free tool · when a job goes wrong', 'Complaint letter to a builder or tradesperson', 'Answer a few questions and get a firm, clear letter that sets out your rights and what you want done, with a deadline. Free, and nothing you type is stored.')}
        <form id="cl-form" class="flex flex-col gap-6" novalidate>
          <fieldset class="flex flex-col gap-3">
            <legend class="text-sm text-[#5C6B65]">What’s the problem?</legend>
            <div class="grid gap-2 sm:grid-cols-2">
              ${choice('poor', 'The work is poor or faulty', true)}
              ${choice('unfinished', 'The work isn’t finished, or is very late')}
              ${choice('price', 'The bill is much more than I expected')}
              ${choice('deposit', 'I paid a deposit and the work never started')}
              ${choice('cancel', 'I want to cancel within 14 days')}
              ${choice('invoice', 'I’m a business and haven’t been paid')}
            </div>
          </fieldset>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]"><span id="cl-you-label">Your name</span><input id="cl-you" autocomplete="name" maxlength="100" class="${field}"></label>
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]"><span id="cl-them-label">The business you used</span><input id="cl-them" maxlength="120" class="${field}"></label>
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65] sm:col-span-2">The job, in a few words<input id="cl-job" maxlength="200" placeholder="e.g. fitting a new bathroom" class="${field}"></label>
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]"><span id="cl-date-label">When it was agreed</span><input id="cl-date" type="date" class="${field}"></label>
            <label class="flex flex-col gap-1.5 text-sm text-[#5C6B65]"><span id="cl-amount-label">How much you’ve paid (£)</span><input id="cl-amount" type="number" inputmode="decimal" min="0" step="0.01" class="${field}"></label>
            <label data-for="poor unfinished price" class="flex flex-col gap-1.5 text-sm text-[#5C6B65] sm:col-span-2">What’s wrong, briefly<textarea id="cl-what" rows="3" maxlength="1200" placeholder="e.g. the shower leaks into the kitchen ceiling, and the tiles are uneven" class="${field}"></textarea></label>
            <label data-for="poor" class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">What you want
              <select id="cl-want" class="${field}"><option value="fix">Put it right at no extra cost</option><option value="reduce">A reduction in the price</option></select>
            </label>
            <label data-for="price" class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">The bill (£)<input id="cl-bill" type="number" inputmode="decimal" min="0" step="0.01" class="${field}"></label>
            <label data-for="price" class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">What you expected to pay (£)<input id="cl-expected" type="number" inputmode="decimal" min="0" step="0.01" class="${field}"></label>
            <label data-for="invoice" class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">Invoice number<input id="cl-invoice" maxlength="40" class="${field}"></label>
            <label data-for="invoice" class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">Invoice amount (£)<input id="cl-invoice-amount" type="number" inputmode="decimal" min="0" step="0.01" class="${field}"></label>
            <label data-for="invoice" class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">Payment was due on<input id="cl-due" type="date" class="${field}"></label>
            <label data-for="deposit poor unfinished price" class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">How you paid
              <select id="cl-method" class="${field}"><option value="transfer">Bank transfer or cash</option><option value="credit">Credit card</option><option value="debit">Debit card</option></select>
            </label>
            <label data-for="poor unfinished price deposit invoice" class="flex flex-col gap-1.5 text-sm text-[#5C6B65]">Deadline for a reply
              <select id="cl-days" class="${field}"><option value="14" selected>14 days</option><option value="7">7 days</option><option value="21">21 days</option><option value="28">28 days</option></select>
            </label>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <button type="submit" class="${button}">${icon('file-pen-line', 16)}Write my letter</button>
            <p id="cl-status" role="status" class="text-sm text-[#5C6B65]"></p>
          </div>
        </form>

        <section id="cl-result" hidden="" aria-live="polite" aria-labelledby="cl-result-title" class="flex flex-col gap-5 rounded-2xl border border-[#EADFC6] bg-[#FFFFFF] p-5 sm:p-7">
          <h2 id="cl-result-title" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em]">Your letter</h2>
          <label for="cl-letter" class="sr-only">Your letter, ready to copy</label>
          <textarea id="cl-letter" rows="18" class="w-full rounded-xl border border-[#EADFC6] bg-[#FFF9EE] px-4 py-3 text-[15px] leading-relaxed text-[#1E4A3E] outline-none focus:border-[#E9A23B]"></textarea>
          <p class="text-sm text-[#5C6B65]">Edit anything above, then copy it into an email or print and post it. Keep a copy, and send it to the address on their quote or invoice.</p>
          <div class="flex flex-wrap gap-3">
            <button type="button" id="cl-copy" class="${button}">${icon('copy', 16)}Copy letter</button>
            <button type="button" id="cl-download" class="${quiet}">${icon('download', 16)}Download</button>
          </div>
          <div class="flex flex-col gap-2 border-t border-[#EADFC6] pt-4">
            <h3 class="text-base font-normal tracking-tight">If they don’t reply in time</h3>
            <ul id="cl-next" class="flex flex-col gap-2 text-[15px] leading-relaxed text-[#1E4A3E]"></ul>
          </div>
        </section>

        <aside class="flex flex-col gap-3 rounded-2xl bg-[#FBF1DE] p-5 text-sm leading-relaxed text-[#5C6B65] sm:p-6">
          <p><span class="text-[#1E4A3E]">Your rights, briefly.</span> Under the Consumer Rights Act 2015, a business must do the work with reasonable care and skill, in a reasonable time if no date was agreed, and for a reasonable price if no price was agreed. If the work isn’t up to standard you can ask them to put it right, at their cost and within a reasonable time, and if they can’t or won’t, ask for a price reduction. If you agreed the job at home rather than at their premises, you usually have 14 days to cancel.</p>
          <p>These rights are for customers who aren’t businesses, in England, Wales and Scotland (Northern Ireland is similar). Not legal advice. For help, call the <a href="https://www.citizensadvice.org.uk/consumer/get-more-help/if-you-need-more-help-about-a-consumer-issue/" rel="noopener" class="${link}">Citizens Advice consumer helpline</a> on 0808 223 1133.</p>
          <p class="border-t border-[#EADFC6] pt-3">Before the next job, <a href="/check" class="${link}">check the company</a> and paste the quote into the <a href="/tools/quote-analyser" class="${link}">quote and contract checker</a>.</p>
        </aside>

        <script>
          (() => {
            const $ = id => document.getElementById(id);
            const type = () => document.querySelector('input[name="cl-type"]:checked').value;
            const money = n => '£' + Number(n).toLocaleString('en-GB', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });
            const long = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
            const today = new Date().toISOString().slice(0, 10);
            const plus = days => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
            const labels = { invoice: ['Your business name', 'The customer (business or person)', 'When the work was finished', 'Paid so far (£)'] };
            const sync = () => {
              const t = type();
              document.querySelectorAll('[data-for]').forEach(el => { el.hidden = !el.dataset.for.split(' ').includes(t); });
              const [you, them, date, amount] = labels[t] || ['Your name', 'The business you used', 'When it was agreed', 'How much you’ve paid (£)'];
              $('cl-you-label').textContent = you; $('cl-them-label').textContent = them; $('cl-date-label').textContent = date; $('cl-amount-label').textContent = amount;
            };
            document.querySelectorAll('input[name="cl-type"]').forEach(r => r.addEventListener('change', sync));
            sync();

            const item = text => '<li class="flex items-start gap-2.5"><span aria-hidden="true" class="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E9A23B]"></span><span>' + text + '</span></li>';
            const A = (href, text) => '<a href="' + href + '" class="text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4"' + (href.startsWith('http') ? ' rel="noopener"' : '') + '>' + text + '</a>';

            $('cl-form').addEventListener('submit', event => {
              event.preventDefault();
              const t = type();
              const you = $('cl-you').value.trim(), them = $('cl-them').value.trim(), job = $('cl-job').value.trim();
              const status = $('cl-status');
              if (!you || !them || !job) { status.textContent = 'Fill in your name, theirs and the job.'; return; }
              status.textContent = '';
              const agreed = $('cl-date').value, paid = $('cl-amount').value, what = $('cl-what').value.trim();
              const days = Number($('cl-days').value || 14), by = long(plus(days));
              const method = $('cl-method').value;
              const p = [];
              const when = agreed ? ' on ' + long(agreed) : '';
              const paidLine = paid ? ' I have paid you ' + money(paid) + ' so far.' : '';
              let subject = '';
              if (t === 'poor') {
                subject = 'Complaint about ' + job;
                p.push('I am writing about the work you agreed to carry out for me' + when + ': ' + job + '.' + paidLine);
                p.push('The work has not been carried out with reasonable care and skill, as required by section 49 of the Consumer Rights Act 2015.' + (what ? ' Specifically: ' + what : ''));
                p.push($('cl-want').value === 'fix'
                  ? 'Under section 55 of the Act, I am asking you to put this right at no extra cost to me. Please contact me by ' + by + ' to arrange a date for the work, which should be completed within a reasonable time and without significant inconvenience to me.'
                  : 'As the work has not been done to the required standard, under section 56 of the Act I am asking for an appropriate reduction in the price. Please reply by ' + by + ' with your proposal.');
              } else if (t === 'unfinished') {
                subject = 'Unfinished work: ' + job;
                p.push('I am writing about the work you agreed to carry out for me' + when + ': ' + job + '.' + paidLine);
                p.push('The work has not been completed' + (what ? '. ' + what : '') + '. Where no completion date was agreed, section 52 of the Consumer Rights Act 2015 requires the work to be done within a reasonable time, and that time has passed.');
                p.push('Please confirm by ' + by + ' the date you will return and complete the work. If you do not, I will arrange for another business to finish it and will seek to recover the extra cost from you.');
              } else if (t === 'price') {
                subject = 'Your bill for ' + job;
                const bill = $('cl-bill').value, expected = $('cl-expected').value;
                p.push('I am writing about your bill' + (bill ? ' of ' + money(bill) : '') + ' for ' + job + (agreed ? ', agreed on ' + long(agreed) : '') + '.' + paidLine);
                p.push('No fixed price was agreed' + (expected ? ', and I was led to expect around ' + money(expected) : '') + '. Under section 51 of the Consumer Rights Act 2015, where no price is agreed I only have to pay a reasonable price for the work.' + (what ? ' ' + what : ''));
                p.push('Please send me an itemised breakdown of the labour and materials, and a revised bill reflecting a reasonable price, by ' + by + '. I am happy to pay a reasonable amount for the work done.');
              } else if (t === 'deposit') {
                subject = 'Refund of my deposit: ' + job;
                p.push('On ' + (agreed ? long(agreed) : '[date]') + ' I paid you a deposit' + (paid ? ' of ' + money(paid) : '') + ' for ' + job + '. The work has not started, and you have not given me a date when it will.');
                p.push('As the work has not been provided within a reasonable time, please refund my deposit in full by ' + by + '.');
              } else if (t === 'cancel') {
                subject = 'Cancellation of our contract';
                p.push('I am writing to cancel the contract for ' + job + (agreed ? ', which we agreed on ' + long(agreed) : '') + '. As the contract was agreed at my home rather than at your business premises, I am cancelling within the 14-day cancellation period under the Consumer Contracts (Information, Cancellation and Additional Charges) Regulations 2013.');
                p.push('Please refund any payment I have made' + (paid ? ' (' + money(paid) + ')' : '') + ' within 14 days, as the Regulations require. If I asked you to start work within the cancellation period, I understand I may need to pay for work already done.');
              } else {
                subject = 'Unpaid invoice' + ($('cl-invoice').value.trim() ? ' ' + $('cl-invoice').value.trim() : '');
                const amount = $('cl-invoice-amount').value, due = $('cl-due').value;
                p.push('Our invoice' + ($('cl-invoice').value.trim() ? ' ' + $('cl-invoice').value.trim() : '') + (amount ? ' for ' + money(amount) : '') + ' for ' + job + (due ? ' was due for payment on ' + long(due) : '') + ' and remains unpaid, despite previous reminders.' + (paid && Number(paid) > 0 ? ' We have received ' + money(paid) + ' so far.' : ''));
                p.push('Please pay the full amount by ' + by + '. If the customer is a business, we are entitled to charge statutory interest and fixed compensation under the Late Payment of Commercial Debts (Interest) Act 1998, and we will do so if payment is not received.');
                p.push('If payment is not received by that date, we may start court proceedings to recover the debt, interest and costs without further notice. If there is a reason you have not paid, please contact us now so we can resolve it.');
              }
              const greeting = 'Dear ' + them + ',';
              const close = t === 'invoice' ? 'Yours faithfully,' : 'Yours sincerely,';
              $('cl-letter').value = [long(today), '', 'Subject: ' + subject, '', greeting, '', ...p.flatMap(x => [x, '']), close, '', you].join('\\n');

              const next = [];
              if (t !== 'invoice') {
                if (method === 'credit') next.push('You paid by credit card, so for anything between £100 and £30,000 your card provider may be jointly responsible (Section 75 of the Consumer Credit Act). Contact them with a copy of this letter.');
                if (method === 'debit') next.push('You paid by debit card, so ask your bank about a chargeback. There are time limits, usually within 120 days.');
                next.push('If they belong to a trade association or scheme, such as Gas Safe, NICEIC, TrustMark or the Federation of Master Builders, use its complaints process.');
                next.push('Get free advice from the ' + A('https://www.citizensadvice.org.uk/consumer/', 'Citizens Advice consumer service') + ' on 0808 223 1133.');
                next.push('As a last resort, claim through the small claims court for up to £10,000 in England and Wales with ' + A('https://www.gov.uk/make-court-claim-for-money', 'Money Claim Online') + '. Keep photos, messages, quotes and receipts.');
                next.push('Need someone to put it right? ' + A('/brief', 'Post the job for free') + ' and get quotes from checked businesses, and ' + A('/check', 'check any company') + ' before you pay.');
              } else {
                next.push('Work out the interest and compensation you can add with the ' + A('/tools/late-payment-interest', 'late payment interest calculator') + '.');
                next.push('If the customer is an individual or sole trader, the Pre-Action Protocol for Debt Claims asks you to give them 30 days and an information sheet before going to court.');
                next.push('Claim online for up to £10,000 through the small claims track with ' + A('https://www.gov.uk/make-court-claim-for-money', 'Money Claim Online') + '.');
                next.push('Next time, send a free Hobwell ' + A('/join', 'quote link and invoice') + ', so the price and payment terms are agreed in writing from the start.');
              }
              $('cl-next').innerHTML = next.map(item).join('');
              $('cl-result').hidden = false;
              $('cl-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
              window.va?.('event', { name: 'Complaint letter written', data: { type: t } });
            });
            $('cl-copy').addEventListener('click', async () => {
              await navigator.clipboard?.writeText($('cl-letter').value).catch(() => {});
              $('cl-copy').lastChild.textContent = 'Copied';
              setTimeout(() => { $('cl-copy').lastChild.textContent = 'Copy letter'; }, 1500);
            });
            $('cl-download').addEventListener('click', () => {
              const url = URL.createObjectURL(new Blob([$('cl-letter').value], { type: 'text/plain' }));
              const a = Object.assign(document.createElement('a'), { href: url, download: 'letter.txt' });
              document.body.appendChild(a); a.click(); a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            });
          })();
        </script>`
}
