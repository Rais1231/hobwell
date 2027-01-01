import 'server-only'
import { newToolPage, toolHero } from '@/lib/pages/tool-shell'

// /tools/complaint-letter on the new design (runs/2026-12-31-tool-pages.md). Same behaviour as before
// (lib/pages/complaint-letter.ts, kept for rollback): the letter is written in the browser and nothing is sent or
// stored. The letter's wording is unchanged: it sets out the Consumer Rights Act 2015 (s49 care and skill, s51
// reasonable price, s52 reasonable time, s55 repeat performance, s56 price reduction) and the Consumer Contracts
// Regulations 2013 (14-day cancellation). Fixed on the way: two onward links went to pages that now redirect.

const choice = (value: string, label: string, checked = false) =>
  `<label class="choice"><input type="radio" name="cl-type" value="${value}"${checked ? ' checked' : ''}> <span>${label}</span></label>`

export function complaintLetterPage() {
  const body = `
    ${toolHero('Free tool · when a job goes wrong', 'Complaint letter to a builder or tradesperson', 'Answer a few questions and get a firm, clear letter that sets out your rights, what you want done and by when. Free, and nothing you type is stored.')}
    <section class="section section--short" aria-label="Write your letter">
      <div class="container grid top">
        <form id="cl-form" class="span-8 card stack gap-3" novalidate>
          <fieldset class="stack gap-1">
            <legend class="h3">What’s the problem?</legend>
            <div class="choice-grid">
              ${choice('poor', 'The work is poor or faulty', true)}
              ${choice('unfinished', 'The work isn’t finished, or is very late')}
              ${choice('price', 'The bill is much more than I expected')}
              ${choice('deposit', 'I paid a deposit and the work never started')}
              ${choice('cancel', 'I want to cancel within 14 days')}
              ${choice('invoice', 'I’m a business and haven’t been paid')}
            </div>
          </fieldset>
          <div class="field"><label for="cl-you"><span id="cl-you-label">Your name</span></label><input id="cl-you" autocomplete="name" maxlength="100"></div>
          <div class="field"><label for="cl-them"><span id="cl-them-label">The business you used</span></label><input id="cl-them" maxlength="120"></div>
          <div class="field"><label for="cl-job">The job, in a few words</label><p id="cl-job-hint" class="hint">For example, fitting a new bathroom.</p><input id="cl-job" maxlength="200" aria-describedby="cl-job-hint"></div>
          <div class="field"><label for="cl-date"><span id="cl-date-label">When it was agreed</span></label><input id="cl-date" class="input-short-date" type="date"></div>
          <div class="field"><label for="cl-amount"><span id="cl-amount-label">How much you’ve paid (£)</span></label><input id="cl-amount" class="input-short" type="number" inputmode="decimal" min="0" step="0.01"></div>
          <div class="field" data-for="poor unfinished price"><label for="cl-what">What’s wrong, briefly</label><p id="cl-what-hint" class="hint">For example, the shower leaks into the kitchen ceiling and the tiles are uneven.</p><textarea id="cl-what" rows="3" maxlength="1200" aria-describedby="cl-what-hint"></textarea></div>
          <div class="field" data-for="poor"><label for="cl-want">What you want</label><select id="cl-want"><option value="fix">Put it right at no extra cost</option><option value="reduce">A reduction in the price</option></select></div>
          <div class="field" data-for="price"><label for="cl-bill">The bill (£)</label><input id="cl-bill" class="input-short" type="number" inputmode="decimal" min="0" step="0.01"></div>
          <div class="field" data-for="price"><label for="cl-expected">What you expected to pay (£)</label><input id="cl-expected" class="input-short" type="number" inputmode="decimal" min="0" step="0.01"></div>
          <div class="field" data-for="invoice"><label for="cl-invoice">Invoice number</label><input id="cl-invoice" maxlength="40"></div>
          <div class="field" data-for="invoice"><label for="cl-invoice-amount">Invoice amount (£)</label><input id="cl-invoice-amount" class="input-short" type="number" inputmode="decimal" min="0" step="0.01"></div>
          <div class="field" data-for="invoice"><label for="cl-due">Payment was due on</label><input id="cl-due" class="input-short-date" type="date"></div>
          <div class="field" data-for="deposit poor unfinished price"><label for="cl-method">How you paid</label><select id="cl-method"><option value="transfer">Bank transfer or cash</option><option value="credit">Credit card</option><option value="debit">Debit card</option></select></div>
          <div class="field" data-for="poor unfinished price deposit invoice"><label for="cl-days">Deadline for a reply</label><select id="cl-days"><option value="14" selected>14 days</option><option value="7">7 days</option><option value="21">21 days</option><option value="28">28 days</option></select></div>
          <div><button type="submit" class="btn btn-main">Write my letter</button></div>
          <p id="cl-status" class="hint" role="status"></p>
        </form>
      </div>
    </section>

    <section id="cl-result" class="section section--short tint" aria-live="polite" aria-labelledby="cl-result-title" hidden>
      <div class="container grid">
        <div class="span-8 stack gap-3">
          <h2 id="cl-result-title" class="h2" tabindex="-1">Your letter</h2>
          <div class="field">
            <label for="cl-letter">Edit anything, then copy it into an email, or print and post it</label>
            <textarea id="cl-letter" rows="18"></textarea>
          </div>
          <div class="qc-actions">
            <button type="button" id="cl-copy" class="btn btn-main">Copy the letter</button>
            <button type="button" id="cl-download" class="plain link link-tap">Download it</button>
          </div>
          <p class="small">Keep a copy, and send it to the address on their quote or invoice.</p>
          <div class="stack gap-2 tier-block">
            <h3 class="h3">If they don’t reply in time</h3>
            <ul id="cl-next" class="ticks"></ul>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--short" aria-labelledby="cl-rights-title">
      <div class="container grid">
        <div class="span-8 stack gap-2">
          <h2 id="cl-rights-title" class="h3">Your rights, briefly</h2>
          <p>Under the Consumer Rights Act 2015, a business must do the work with reasonable care and skill. If no date was agreed, it must be done in a reasonable time. If no price was agreed, the price must be reasonable.</p>
          <p>If the work isn’t up to standard, you can ask them to put it right at their cost. If they can’t or won’t, you can ask for a price reduction. If you agreed the job at home rather than at their premises, you usually have 14 days to cancel.</p>
          <p class="small">These rights are for customers who aren’t businesses, in England, Wales and Scotland. Northern Ireland is similar. This isn’t legal advice: for help, call the <a class="link" href="https://www.citizensadvice.org.uk/consumer/get-more-help/if-you-need-more-help-about-a-consumer-issue/" target="_blank" rel="noopener noreferrer">Citizens Advice consumer helpline<span class="sr-only"> (opens in a new tab)</span></a> on 0808 223 1133.</p>
          <p>Before the next job, <a class="link" href="/check">check the company</a> and <a class="link" href="/tools/quote-analyser">check the quote</a>.</p>
        </div>
      </div>
    </section>`

  return newToolPage(
    {
      slug: 'complaint-letter',
      name: 'Complaint letter',
      title: 'Complaint letter to a builder: free template | Hobwell',
      description: 'Write a firm complaint letter to a builder or tradesperson about poor work, unfinished work, an unfair bill or getting a deposit back, using your Consumer Rights Act rights. Free.',
    },
    body,
    `<script>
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

            const item = text => '<li>' + text + '</li>';
            const A = (href, text) => '<a href="' + href + '" class="link"' + (href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + text + (href.startsWith('http') ? '<span class="sr-only"> (opens in a new tab)</span>' : '') + '</a>';

            $('cl-form').addEventListener('submit', event => {
              event.preventDefault();
              const t = type();
              const you = $('cl-you').value.trim(), them = $('cl-them').value.trim(), job = $('cl-job').value.trim();
              const status = $('cl-status');
              if (!you || !them || !job) { status.textContent = 'Fill in your name, theirs and the job.'; $(!you ? 'cl-you' : !them ? 'cl-them' : 'cl-job').focus(); return; }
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
                next.push('Builder gone quiet? ' + A('/tools/company-watch', 'Get an email if their company closes') + ', so you can act before it’s too late to claim.');
                next.push('As a last resort, claim through the small claims court for up to £10,000 in England and Wales with ' + A('https://www.gov.uk/make-court-claim-for-money', 'Money Claim Online') + '. Keep photos, messages, quotes and receipts.');
                next.push('Need someone to put it right? ' + A('/brief', 'Post the job for free') + ' and get quotes from checked businesses, and ' + A('/check', 'check any company') + ' before you pay.');
              } else {
                next.push('See the interest and fixed compensation you can add on ' + A('https://www.gov.uk/late-commercial-payments-interest-debt-recovery', 'GOV.UK: late commercial payments') + '.');
                next.push('If the customer is an individual or sole trader, the Pre-Action Protocol for Debt Claims asks you to give them 30 days and an information sheet before going to court.');
                next.push('Claim online for up to £10,000 through the small claims track with ' + A('https://www.gov.uk/make-court-claim-for-money', 'Money Claim Online') + '.');
                next.push('Next time, send a free Hobwell ' + A('/business', 'quote link and invoice') + ', so the price and payment terms are agreed in writing from the start.');
              }
              $('cl-next').innerHTML = next.map(item).join('');
              $('cl-result').hidden = false;
              $('cl-result-title').focus({ preventScroll: true });
              $('cl-result').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
              window.va?.('event', { name: 'Complaint letter written', data: { type: t } });
            });
            $('cl-copy').addEventListener('click', async () => {
              await navigator.clipboard?.writeText($('cl-letter').value).catch(() => {});
              $('cl-copy').textContent = 'Copied';
              setTimeout(() => { $('cl-copy').textContent = 'Copy the letter'; }, 1500);
            });
            $('cl-download').addEventListener('click', () => {
              const url = URL.createObjectURL(new Blob([$('cl-letter').value], { type: 'text/plain' }));
              const a = Object.assign(document.createElement('a'), { href: url, download: 'letter.txt' });
              document.body.appendChild(a); a.click(); a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            });
          })();
</script>`,
  )
}
