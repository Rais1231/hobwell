// The trade dashboard's behaviour, moved unchanged from public/hobwell/trade.html (kept for rollback) on 1 Jan 2027.
// Only the HTML it builds was translated to the new design's classes (site.css .dash); every request, ID and message is
// the same. Page: lib/pages/trade-page.ts. Record: docs/design-rulebook/runs/2027-01-01-trade-dashboard.md.
      (() => {
        const $ = id => document.getElementById(id);
        const esc = text => String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
        const money = value => '£' + Math.round(value).toLocaleString('en-GB');
        // UK numbers spaced the way people read them: 07700 900456, 020 7946 0018, 01494 123456. Links keep the raw number.
        const ukPhone = raw => {
          const digits = String(raw || '').replace(/\D/g, '').replace(/^44/, '0');
          if (digits.length !== 11 || digits[0] !== '0') return String(raw || '');
          return digits.startsWith('02') ? `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}` : `${digits.slice(0, 5)} ${digits.slice(5)}`;
        };
        const icons = () => window.lucide && lucide.createIcons({ attrs: { 'stroke-width': 1.5, 'aria-hidden': 'true' } });
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const announce = text => { $('setting-status').textContent = text; };

        // Example work for the preview. Real calls, quotes and cancellations replace these once connected.
        const example = business => ({
          calls: [
            { id: 'c1', who: 'Priya · High Wycombe', when: 'Today, 10:42 · you were on a job', job: 'Leaking radiator valve in the hall', price: 95, slot: 'Thu 9–11am', chat: [
              ['you', `Hi, it’s ${business}. Sorry I missed you, I’m on a job. What do you need a hand with?`],
              ['them', 'Radiator valve is leaking in the hall. Could someone come this week?'],
              ['you', 'Yes. A valve swap is usually £95 all in. I can do Thursday 9–11am. Shall I book it?'],
              ['them', 'Thursday works, thank you'],
            ] },
            { id: 'c2', who: 'Mark · Marlow', when: 'Yesterday, 4:15pm · you were driving', job: 'Bathroom tap and shower mixer replaced', price: 325, slot: 'Mon 1–4pm', chat: [
              ['you', `Hi, it’s ${business}. Sorry I missed your call, I was driving. How can I help?`],
              ['them', 'Need the bath tap and shower mixer swapped, both dripping'],
              ['you', 'I can supply and fit both for £325, fixed. Monday 1–4pm is free. Want it?'],
            ] },
          ],
          quotes: [
            { id: 'q1', who: 'Helen · Beaconsfield', job: 'Six garden fence panels and two posts', price: 680, quiet: 'Sent 3 days ago · opened twice, no reply' },
            { id: 'q2', who: 'Tom · Amersham', job: 'Utility room sink, tap and shut-off valve', price: 470, quiet: 'Sent 2 days ago · no reply yet' },
          ],
          gaps: [
            { id: 'g1', when: 'Tomorrow, 8–10am', what: 'Boiler service cancelled last night', price: 140, waitlist: 3 },
            { id: 'g2', when: 'Friday, 2–4pm', what: 'Small repairs visit cancelled this morning', price: 140, waitlist: 2 },
          ],
        });

        let data = null;
        let settings = null;
        const done = new Set();

        function tween(element, to) {
          const from = Number(element.dataset.value || 0);
          element.dataset.value = String(to);
          if (reduced.matches || from === to) { element.textContent = money(to); return; }
          const start = performance.now();
          const step = now => {
            const t = Math.min(1, (now - start) / 600);
            const eased = 1 - Math.pow(1 - t, 3);
            element.textContent = money(from + (to - from) * eased);
            if (t < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }

        // Totals for the example sections only. The top card shows real jobs (see renderHero).
        function renderTotals() {
          const calls = data.calls.filter(c => !done.has(c.id));
          const callTotal = calls.reduce((s, c) => s + c.price, 0);
          document.querySelector('[data-total="calls"]').textContent = calls.length ? `${money(callTotal)} from missed calls` : 'Missed calls: all caught up';
          document.querySelector('[data-total="quotes"]').textContent = `${money(data.quotes.reduce((s, q) => s + q.price, 0))} in quiet quotes`;
          document.querySelector('[data-total="gaps"]').textContent = `${money(data.gaps.reduce((s, g) => s + g.price, 0))} in slots to refill`;
        }

        const card = (inner, id) => `<li data-card="${id}" class="card card-tight">${inner}</li>`;
        const head = (title, sub, price) => `
          <div class="row-between">
            <div class="min-w-0"><p >${esc(title)}</p><p class="row"><i data-lucide="clock" class="icon"></i>${esc(sub)}</p></div>
            <p class="h3 tabular">${money(price)}</p>
          </div>`;
        const bigButton = (action, label, icon) => `<button type="button" data-action="${action}" class="btn btn-main btn-sm"><i data-lucide="${icon}" class="icon"></i>${esc(label)}</button>`;
        const doneLine = text => `<p role="status" class="notice is-info row"><i data-lucide="circle-check" class="icon"></i><span>${esc(text)}</span></p>`;

        function renderCalls() {
          $('calls-list').innerHTML = data.calls.map(c => card(`
            ${head(c.who, c.when, c.price)}
            <p >${esc(c.job)}</p>
            <ol aria-label="Text conversation Hobwell had for you" class="notice is-info stack gap-1">
              ${c.chat.map(([from, text]) => `<li class="bubble small ${from === 'you' ? 'bubble--me' : 'bubble--them'}"><span class="sr-only">${from === 'you' ? 'Hobwell, for you: ' : 'Customer: '}</span>${esc(text)}</li>`).join('')}
            </ol>
            ${done.has(c.id) ? doneLine(`Booked for ${c.slot}. ${c.who.split(' ·')[0]} gets a confirmation text.`) : bigButton(`confirm:${c.id}`, `Confirm ${money(c.price)} · ${c.slot}`, 'calendar-check')}`, c.id)).join('');
        }

        function renderQuotes() {
          $('quotes-list').innerHTML = data.quotes.map(q => card(`
            ${head(q.who, q.quiet, q.price)}
            <p >${esc(q.job)}</p>
            ${done.has(q.id)
              ? doneLine(`Nudge sent. We’ll tell you when ${q.who.split(' ·')[0]} replies.`)
              : `${settings.autoQuotes ? `<p class="small">Autopilot will nudge tomorrow at 9am.</p>` : ''}${bigButton(`nudge:${q.id}`, settings.autoQuotes ? 'Nudge now instead' : 'Send nudge', 'send')}`}`, q.id)).join('');
        }

        function renderGaps() {
          $('gaps-list').innerHTML = data.gaps.map(g => card(`
            ${head(g.when, g.what, g.price)}
            <p class="row"><i data-lucide="users" class="icon"></i>${g.waitlist} people nearby on your waitlist · fixed price ${money(g.price)}</p>
            ${done.has(g.id) ? doneLine(`Offer sent to ${g.waitlist} people. The first to accept gets the slot.`) : bigButton(`fill:${g.id}`, 'Fill this slot', 'calendar-plus')}`, g.id)).join('');
        }

        function renderSettings() {
          document.querySelectorAll('[role="switch"][data-setting]').forEach(button => {
            button.setAttribute('aria-checked', String(Boolean(settings[button.dataset.setting])));
          });
          $('calls-switch-note').textContent = settings.autoCalls ? 'On: every missed call gets a text back within a minute.' : 'Off: missed calls go to your voicemail as normal.';
          const paused = settings.pausedUntil ? new Date(settings.pausedUntil) : null;
          $('paused-banner').hidden = !paused;
          if (paused) $('paused-text').textContent = `Paused until ${paused.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.`;
          $('pause-button').hidden = Boolean(paused);
        }

        function renderAll() {
          renderCalls(); renderQuotes(); renderGaps(); renderTotals(); renderSettings(); icons();
        }

        async function save(change, message) {
          const before = { ...settings };
          settings = { ...settings, ...change };
          renderAll();
          try {
            const res = await fetch('/api/trade/account', { method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change) });
            if (!res.ok) throw new Error('save failed');
            settings = await res.json();
            renderAll();
            announce(message);
            if ('openDirectory' in change) loadRecord();
          } catch {
            settings = before;
            renderAll();
            announce('That didn’t save. Check your connection and try again.');
          }
        }

        // "Pass a job on" (lib/pass-on.ts): the link, a trade to suggest, and how many jobs have been passed on.
        const PASS_SERVICES = ['Plumbing', 'Electrical', 'Handyman', 'Air conditioning / HVAC', 'Gardening & fencing', 'Heating', 'Roofing & driveways', 'Building & extensions', 'Tree removal', 'Roof & driveway cleaning', 'Move-in / move-out clearance', 'Mechanic', 'Accounting & tax', 'Tutoring / 11+ / GCSE / A-level', 'Web development / AI / software'];
        function renderPassOn(passOn, businessName) {
          if (!passOn) return;
          $('pass-on').hidden = false;
          $('pass-on-inactive').hidden = passOn.active;
          const select = $('pass-on-service');
          if (select.options.length === 1) select.insertAdjacentHTML('beforeend', PASS_SERVICES.map(s => `<option>${esc(s)}</option>`).join(''));
          const update = () => {
            const url = passOn.url + (select.value ? '?service=' + encodeURIComponent(select.value) : '');
            $('pass-on-link').value = url;
            const message = `Sorry, I can’t take this job on, but Hobwell can find you a checked local professional for free. Describe what you need here: ${url}`;
            $('pass-on-whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(message);
          };
          select.onchange = update;
          update();
          $('pass-on-credit').textContent = passOn.creditPence > 0 ? `Credit available: £${(passOn.creditPence / 100).toFixed(2)}.` : '';
          $('pass-on-count').textContent = passOn.passedOn == null ? '' : passOn.passedOn === 0 ? 'No jobs passed on yet.' : `You’ve passed on ${passOn.passedOn} job${passOn.passedOn === 1 ? '' : 's'}. Thank you.`;
        }

        function renderRecord(account) {
          renderPassOn(account.passOn, account.businessName);
          const record = account.record;
          if (!record) return;
          $('record-on').hidden = !record.listed;
          $('record-off').hidden = record.listed;
          if (!record.listed) {
            $('record-off').textContent = account.openDirectory
              ? 'Your record goes live as soon as your ID and insurance are checked. Add them under Get ready for jobs, and we’ll check them against the official source.'
              : 'Turn on “List me in the open directory” in Your data below to make your record public. You can turn it off again at any time.';
            return;
          }
          // Limited companies get the badge by company number (and a PNG for email); sole traders the record badge.
          const badge = record.badge?.svg || `${record.url}/badge`;
          const alt = `${esc(account.businessName)}: checked on Hobwell`;
          $('record-link').value = record.url;
          $('record-open').href = record.url;
          // A reply to a "need a plumber" post: who they are, their checked record, and a link that sends the job to
          // them first (/brief?for=). Written once; the trade edits it to answer the actual post.
          if (record.id) {
            const payUrl = `${new URL(record.url).origin}/pay/${encodeURIComponent(record.id)}`;
            const depositText = `Before you pay the deposit, you can check our company, ID and insurance, and that these bank details are really ours, on Hobwell: ${payUrl}`;
            $('deposit-line').value = depositText;
            $('deposit-whatsapp').href = `https://wa.me/?text=${encodeURIComponent(depositText)}`;
            $('deposit-preview').href = payUrl;
          }
          $('trust-line').value = `${record.badge?.png ? 'ID, insurance and company record' : 'ID and insurance'} checked on Hobwell: ${record.url}`;
          if (record.id && !$('reply-message').value) {
            const origin = new URL(record.url).origin;
            const areas = (account.areas || []).slice(0, 3).join(', ');
            const what = account.tradeType ? account.tradeType.toLowerCase() : 'tradesperson';
            $('reply-message').value = `Hi, I’m ${account.businessName}, a ${what}${areas ? ` covering ${areas}` : ''}. Happy to help. My ID and insurance are checked on Hobwell: ${record.url}\nIf you send me the details here, I’ll quote: ${origin}/brief?for=${encodeURIComponent(record.id)}&utm_source=reply&utm_medium=social`;
          }
          $('record-badge').src = badge;
          $('record-badge').alt = `${account.businessName}: checked on Hobwell`;
          // Clicking a badge runs a live, signed check (/verify/<id>), which links on to the full record.
          const verifyLink = record.id ? `${new URL(record.url).origin}/verify/${record.id}` : record.url;
          $('record-embed').value = `<a href="${verifyLink}"><img src="${badge}" alt="${alt}" width="360" height="104"></a>`;
          // Every listed business gets the image badge: by company number for limited companies, by record otherwise.
          const pngBadge = record.badge?.png || `${record.url}/badge?format=png`;
          $('record-quote-line').value = `ID and insurance checked by Hobwell. Check us live before you pay: ${verifyLink}`;
          $('record-email-embed').value = `<a href="${verifyLink}"><img src="${pngBadge}" alt="${alt}" width="360" height="104" style="border:0"></a>`;
          $('record-badge-png').href = `${record.url}/badge?format=png&download=1`;
          $('record-qr-png').href = `${record.url}/qr?format=png&download=1`;
          $('record-qr').src = `${record.url}/qr`;
          $('record-qr-download').href = `${record.url}/qr?download=1`;
          $('record-stickers').href = `${record.url}/sticker`;
        }

        async function loadRecord() {
          try {
            const res = await fetch('/api/trade/account', { credentials: 'same-origin', cache: 'no-store' });
            if (res.ok) renderRecord(await res.json());
          } catch {}
        }

        document.addEventListener('click', async event => {
          const button = event.target.closest('[data-copy]');
          if (!button) return;
          const field = $(button.dataset.copy);
          try {
            await navigator.clipboard.writeText(field.value);
            announce('Copied.');
          } catch {
            field.focus();
            field.select();
            announce('Select the text and copy it.');
          }
        });

        document.addEventListener('click', event => {
          const sw = event.target.closest('[role="switch"][data-setting]');
          if (sw) {
            const key = sw.dataset.setting;
            const on = !settings[key];
            const label = sw.getAttribute('aria-label');
            save({ [key]: on }, `${label}: ${on ? 'on' : 'off'}. Saved.`);
            return;
          }
          const action = event.target.closest('[data-action]');
          if (!action) return;
          const [kind, id] = action.dataset.action.split(':');
          done.add(id);
          if (kind === 'confirm') {
            const call = data.calls.find(c => c.id === id);
            announce(`Example booked: ${money(call.price)}. Nothing was sent.`);
          }
          renderAll();
          const cardEl = document.querySelector(`[data-card="${id}"]`);
          if (cardEl && !reduced.matches) cardEl.animate([{ transform: 'scale(0.985)', opacity: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
        });

        // Pause / on holiday
        const pauseMenu = $('pause-menu');
        const setPauseMenu = open => { pauseMenu.hidden = !open; $('pause-button').setAttribute('aria-expanded', String(open)); if (open) pauseMenu.querySelector('button').focus(); };
        $('pause-button').addEventListener('click', () => setPauseMenu(pauseMenu.hidden));
        document.addEventListener('keydown', event => { if (event.key === 'Escape' && !pauseMenu.hidden) { setPauseMenu(false); $('pause-button').focus(); } });
        document.addEventListener('click', event => { if (!pauseMenu.hidden && !event.target.closest('#pause-menu, #pause-button')) setPauseMenu(false); });
        const pauseUntil = choice => {
          const d = new Date();
          if (choice === 'today') { d.setHours(23, 59, 0, 0); }
          else if (choice === 'monday') { const add = ((8 - d.getDay()) % 7) || 7; d.setDate(d.getDate() + add); d.setHours(7, 0, 0, 0); }
          else d.setDate(d.getDate() + (choice === 'week' ? 7 : 14));
          return d.toISOString();
        };
        pauseMenu.addEventListener('click', event => {
          const option = event.target.closest('[data-pause]');
          if (!option) return;
          setPauseMenu(false);
          save({ pausedUntil: pauseUntil(option.dataset.pause) }, 'Catching paused.');
          $('resume-button').focus();
        });
        $('resume-button').addEventListener('click', () => { save({ pausedUntil: null }, 'Catching is back on.'); $('pause-button').focus(); });

        // Match fees: the saved card, recent fees, and (in test mode) a way to try a match.
        const pence = value => '£' + (value / 100).toLocaleString('en-GB', { minimumFractionDigits: value % 100 ? 2 : 0, maximumFractionDigits: 2 });
        const FEE_STATUS = {
          succeeded: ['Paid', 'is-clear'],
          refunded: ['Refunded', ''],
          needs_authentication: ['Needs your OK', 'is-ask'],
          failed: ['Didn’t go through', 'is-serious'],
          processing: ['Processing', ''],
          charging: ['Processing', ''],
          refunding: ['Refunding', ''],
          disputed: ['Disputed with your bank', 'is-serious'],
          pending: ['Waiting', ''],
        };
        let billing = null;
        const billingStatus = text => { $('billing-status').textContent = text; };

        async function billingRequest(body) {
          const res = await fetch('/api/trade/billing', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw Object.assign(new Error(data.error || 'failed'), { data });
          return data;
        }

        // Stripe's secure pages can't open inside a frame (like the preview), so open them in a new tab there.
        const openStripe = url => { if (window.self !== window.top) window.open(url, '_blank', 'noopener'); else location.href = url; };

        function renderBilling() {
          if (!billing || !billing.configured) { $('billing').hidden = true; return; }
          $('billing').hidden = false;
          const card = billing.card;
          const brand = card && card.brand ? card.brand.charAt(0).toUpperCase() + card.brand.slice(1) : '';
          $('billing-summary').textContent = card
            ? `${brand}${card.last4 ? ` ending ${card.last4}` : ''}${card.exp ? `, expires ${card.exp}` : ''}. Charged only when a customer chooses you: £9 to £95, refunded if they don’t reply within 7 days.`
            : 'Add a card so customers can choose you. You’re only charged when one does: £9 to £95, refunded if they don’t reply within 7 days.';
          const f = billing.founding;
          const foundingText = !f ? ''
            : f.member ? (f.freeJobsLeft > 0 ? `You’re a founding trade: your next ${f.freeJobsLeft === 1 ? 'job is' : f.freeJobsLeft + ' jobs are'} free, with no match fee.` : 'You’re a founding trade. You’ve used your free jobs: thank you for being one of the first.')
            : f.placesLeft > 0 ? `Founding offer: the first ${f.places} trades pay no match fee on their first ${f.freeJobs} jobs. ${f.placesLeft} of ${f.places} places left. Your place is confirmed automatically when a customer first chooses you (one per business).`
            : '';
          $('billing-founding').hidden = !foundingText;
          $('billing-founding').querySelector('span').textContent = foundingText;
          $('card-button-label').textContent = card ? 'Change card' : 'Add a card';
          $('test-match').hidden = !(billing.testMode && card);
          $('test-bands').innerHTML = billing.bands.map(b => `<button type="button" data-test-band="${esc(b.id)}" class="btn btn-secondary btn-sm">${esc(b.label)} · ${pence(b.amountPence)}</button>`).join('');
          $('fee-list').innerHTML = billing.fees.map(fee => {
            const [label, tone] = FEE_STATUS[fee.status] || [fee.status, ''];
            const when = new Date(fee.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
            const action = fee.status === 'needs_authentication'
              ? `<button type="button" data-approve-fee="${fee.id}" class="btn btn-main btn-sm">Approve payment</button>`
              : fee.status === 'succeeded' && fee.test ? `<button type="button" data-refund-fee="${fee.id}" class="btn btn-secondary btn-sm">Refund</button>` : '';
            return `<li class="row-between divider">
              <span class="min-w-0"><span class="block">${esc(fee.label)} · ${fee.founding ? `Free <span class="small">(founding offer, ${pence(fee.waivedPence)} waived)</span>` : pence(fee.amountPence)}${fee.creditPence > 0 ? ` <span class="small">(after ${pence(fee.creditPence)} pass-on credit)</span>` : ''}${fee.test ? ' <span class="small">(test)</span>' : ''}</span><span class="small block">${esc(when)}${fee.message && fee.status !== 'succeeded' ? ' · ' + esc(fee.message) : ''}</span></span>
              <span class="row"><span class="badge ${tone}">${esc(label)}</span>${action}</span>
            </li>`;
          }).join('');
          icons();
        }

        async function loadBilling() {
          try {
            const res = await fetch('/api/trade/billing', { credentials: 'same-origin', cache: 'no-store' });
            billing = res.ok ? await res.json() : null;
          } catch { billing = null; }
          // Coming back from Stripe: confirm with the server, which checks with Stripe directly.
          const params = new URLSearchParams(location.search);
          const sessionId = params.get('session_id');
          try {
            if (params.get('card') === 'saved' && sessionId) { billing = await billingRequest({ action: 'confirm-card', sessionId }); billingStatus('Card saved. You’re ready to be chosen.'); }
            else if (params.get('fee') === 'paid' && sessionId) { billing = await billingRequest({ action: 'confirm-fee', sessionId }); billingStatus('Payment approved. Thank you.'); }
            else if (params.get('card') === 'cancelled' || params.get('fee') === 'cancelled') billingStatus('No changes made.');
          } catch { billingStatus('We couldn’t confirm that with Stripe. If you completed it, refresh in a moment.'); }
          if (params.has('card') || params.has('fee')) history.replaceState(null, '', '/trade');
          renderBilling();
        }

        $('card-button').addEventListener('click', async event => {
          const button = event.currentTarget;
          button.disabled = true;
          billingStatus('Opening Stripe’s secure page…');
          try { openStripe((await billingRequest({ action: 'add-card' })).url); billingStatus(window.self !== window.top ? 'Stripe opened in a new tab. Come back here when you’re done.' : ''); }
          catch { billingStatus('We couldn’t open Stripe just now. Please try again.'); }
          button.disabled = false;
        });

        $('billing').addEventListener('click', async event => {
          const test = event.target.closest('[data-test-band]');
          const refund = event.target.closest('[data-refund-fee]');
          const approve = event.target.closest('[data-approve-fee]');
          const target = test || refund || approve;
          if (!target) return;
          target.disabled = true;
          try {
            if (test) {
              billingStatus('Charging the test match fee…');
              const data = await billingRequest({ action: 'test-match', band: test.dataset.testBand });
              billing = data;
              const [label] = FEE_STATUS[data.fee.status] || [data.fee.status];
              billingStatus(`Test match: ${pence(data.fee.amountPence)} · ${label}.`);
            } else if (refund) {
              billing = await billingRequest({ action: 'refund', feeId: Number(refund.dataset.refundFee) });
              billingStatus('Refunded in full.');
            } else {
              openStripe((await billingRequest({ action: 'approve-fee', feeId: Number(approve.dataset.approveFee) })).url);
            }
          } catch (error) {
            billingStatus(error.data && error.data.error === 'no-card' ? 'Add a card first.' : 'That didn’t work. Please try again.');
          }
          renderBilling();
        });

        // ---------- Get ready for jobs: business details and credentials ----------
        let profile = null;
        const MISSING_TEXT = { phone: 'your business phone', areas: 'the areas you cover', services: 'the jobs you take', card: 'a card for match fees', identity: 'an identity check', insurance: 'your public liability insurance', company: 'Companies House to show your company as active (it shows it closed, insolvent or being struck off)' };
        const CRED_STATE = {
          verified: ['Verified', 'is-clear'],
          pending: ['Being checked', 'is-ask'],
          rejected: ['Not accepted', 'is-serious'],
          expired: ['Expired', 'is-serious'],
          none: ['Not added', ''],
        };
        const inputClass = '';

        async function profileRequest(method, body, query = '') {
          const res = await fetch('/api/trade/profile' + query, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw Object.assign(new Error(data.error || 'failed'), { data });
          return data;
        }

        function credentialItem(spec, row) {
          const state = row ? row.state : 'none';
          const [label, tone] = CRED_STATE[state] || CRED_STATE.none;
          const date = row && row.expiresOn ? new Date(row.expiresOn + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
          const detail = row
            ? [row.scheme, spec.type === 'identity' ? null : row.reference, date && (state === 'expired' ? 'expired ' + date : 'until ' + date)].filter(Boolean).join(' · ')
            : spec.help;
          const schemes = spec.schemes ? `<div><label class="small block" for="cred-scheme-${spec.type}">Scheme</label><select id="cred-scheme-${spec.type}" name="scheme" required class="${inputClass}"><option value="">Choose</option>${spec.schemes.map(s => `<option${row && row.scheme === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div>` : '';
          const expiry = spec.expires ? `<div><label class="small block" for="cred-exp-${spec.type}">Valid until</label><input id="cred-exp-${spec.type}" name="expiresOn" type="date" required value="${row && row.expiresOn ? esc(row.expiresOn) : ''}" class="${inputClass}"></div>` : '';
          return `<li class="card card-tight">
            <details${row && state !== 'verified' && state !== 'pending' ? ' open' : ''}>
              <summary class="row-between">
                <span class="min-w-0"><span class="block">${esc(spec.label)}</span><span class="muted block">${esc(detail)}</span>${row && row.note ? `<span class="text-serious small">${esc(row.note)}</span>` : ''}</span>
                <span class="badge ${tone}">${label}</span>
              </summary>
              <form data-credential="${spec.type}" class="grid-2" novalidate>
                ${schemes}
                <div><label class="small block" for="cred-ref-${spec.type}">${esc(spec.referenceLabel)}</label><input id="cred-ref-${spec.type}" name="reference" required maxlength="80" value="${row && spec.type !== 'identity' ? esc(row.reference) : ''}" class="${inputClass}"></div>
                ${expiry}
                <p data-cred-error class="text-serious small hide-empty span-all"></p>
                <div class="row span-all">
                  <button type="submit" class="btn btn-main btn-sm">${row ? 'Update and re-check' : 'Send for checking'}</button>
                  ${row ? `<button type="button" data-remove-credential="${spec.type}" class="btn btn-secondary btn-sm">Remove</button>` : ''}
                </div>
              </form>
            </details>
          </li>`;
        }

        function renderProfile() {
          if (!profile) return;
          const p = profile.profile;
          $('profile-phone').value = p.phone ? ukPhone(p.phone) : '';
          // A company claimed from its check page in the last week (business.html) fills an empty company number.
          let claimed = null;
          try {
            const saved = JSON.parse(localStorage.getItem('hobwell-claim') || 'null');
            if (saved && /^(\d{8}|[A-Z]{2}\d{6})$/.test(saved.n) && Date.now() - saved.at < 7 * 86_400_000) claimed = saved.n;
            if (p.companyNumber || !claimed) localStorage.removeItem('hobwell-claim');
          } catch {}
          $('profile-company').value = p.companyNumber || claimed || '';
          $('profile-company-claim').hidden = Boolean(p.companyNumber) || !claimed;
          $('profile-areas').value = p.areas.join(', ');
          $('profile-services').innerHTML = profile.services.map((s, i) => `<label class="choice"><input type="checkbox" name="services" value="${esc(s)}"${p.services.includes(s) ? ' checked' : ''} class="icon"><span >${esc(s)}</span></label>`).join('');

          const byType = Object.fromEntries(profile.credentials.map(c => [c.type, c]));
          const main = ['identity', 'insurance', ...profile.suggested, ...profile.credentials.map(c => c.type)].filter((t, i, all) => all.indexOf(t) === i);
          const catalog = Object.fromEntries(profile.catalog.map(c => [c.type, c]));
          $('credential-list').innerHTML = main.filter(t => catalog[t]).map(t => credentialItem(catalog[t], byType[t])).join('');
          const extra = profile.catalog.filter(c => !main.includes(c.type));
          $('credential-extra').innerHTML = extra.map(c => credentialItem(c, null)).join('');
          $('more-credentials').hidden = !extra.length;

          const missing = profile.missing.map(m => MISSING_TEXT[m] || m);
          $('ready-summary').textContent = profile.ready
            ? 'You’re ready. Jobs that match your trade, areas and verified credentials come straight to “Jobs for you”.'
            : `Before jobs can be sent to you, we need ${missing.length > 1 ? missing.slice(0, -1).join(', ') + ' and ' + missing[missing.length - 1] : missing[0]}. Anything “being checked” usually takes one working day.`;
          icons();
        }

        async function loadProfile() {
          try { profile = await profileRequest('GET'); } catch { profile = null; }
          renderProfile();
        }

        $('profile-form').addEventListener('submit', async event => {
          event.preventDefault();
          const button = event.submitter || event.currentTarget.querySelector('button[type=submit]');
          const areas = $('profile-areas').value.split(/[,\s]+/).map(a => a.trim().toUpperCase()).filter(Boolean);
          const services = [...document.querySelectorAll('#profile-services input:checked')].map(i => i.value);
          const errors = { 'bad-phone': 'Please enter a UK phone number.', 'bad-areas': 'Use postcode districts like HP11, separated by commas.', 'bad-company-number': 'That doesn’t look like a company number. It’s 8 characters, like 01234567 or SC123456.', 'company-claimed': 'Another business on Hobwell already gave that company number. If it’s yours, email hello@hobwell.co.uk and we’ll sort it out.', 'company-blocked': 'Your company is paused because the register shows it isn’t active. You can switch to your correct company number, but not remove it.' };
          $('profile-error').textContent = '';
          button.disabled = true;
          try {
            const body = { areas, services, companyNumber: $('profile-company').value };
            if ($('profile-phone').value.trim()) body.phone = $('profile-phone').value;
            profile = await profileRequest('PATCH', body);
            renderProfile();
            $('ready-summary').textContent = 'Saved. ' + $('ready-summary').textContent;
          } catch (error) {
            $('profile-error').textContent = errors[error.data && error.data.error] || 'That didn’t save. Please try again.';
          }
          button.disabled = false;
        });

        // Fill the areas from a base postcode and travel radius. It only edits the field; saving the profile
        // still goes through the usual checks.
        (() => {
          const MAX_AREAS = 40;
          const status = text => { $('radius-status').textContent = text; };
          const ERRORS = {
            'bad-postcode': 'That doesn’t look like a postcode. Try one like HP13 5AB, or just HP13.',
            'not-found': 'We couldn’t find that postcode. Please check it and try again.',
            unavailable: 'The postcode lookup isn’t responding just now. Please try again, or type your districts above.',
            'rate-limited': 'Too many lookups for now. Please try again in a little while.',
          };
          const find = async () => {
            const postcode = $('radius-postcode').value.trim();
            if (!postcode) { status('Enter the postcode you work from.'); $('radius-postcode').focus(); return; }
            $('radius-find').disabled = true;
            status('Finding districts…');
            $('radius-results').hidden = true;
            try {
              const res = await fetch(`/api/trade/areas-near?postcode=${encodeURIComponent(postcode)}&miles=${$('radius-miles').value}`, { credentials: 'same-origin', cache: 'no-store' });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) { status(ERRORS[data.error] || 'That didn’t work. Please try again.'); return; }
              const current = new Set($('profile-areas').value.split(/[,\s]+/).map(a => a.trim().toUpperCase()).filter(Boolean));
              $('radius-list').innerHTML = data.districts.map(d => `<label class="choice"><input type="checkbox" value="${esc(d.code)}" checked class="icon"><span class="tabular">${esc(d.code)}</span><span class="small">${d.miles < 0.5 ? 'base' : esc(String(d.miles)) + ' mi'}${d.places ? ' · ' + esc(d.places) : ''}</span>${current.has(d.code) ? '<span class="sr-only"> (already in your areas)</span>' : ''}</label>`).join('');
              $('radius-results').hidden = false;
              status(`${data.districts.length} ${data.districts.length === 1 ? 'district has its' : 'districts have their'} centre within ${$('radius-miles').value} miles of ${data.base}.${data.capped ? ` That’s the nearest ${MAX_AREAS}, the most you can cover.` : ''}`);
            } catch {
              status(ERRORS.unavailable);
            } finally {
              $('radius-find').disabled = false;
            }
          };
          $('radius-find').addEventListener('click', find);
          $('radius-postcode').addEventListener('keydown', event => {
            if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            find();
          });
          $('radius-use').addEventListener('click', () => {
            const picked = [...document.querySelectorAll('#radius-list input:checked')].map(i => i.value);
            const current = $('profile-areas').value.split(/[,\s]+/).map(a => a.trim().toUpperCase()).filter(Boolean);
            const merged = [...new Set([...current, ...picked])];
            const kept = merged.slice(0, MAX_AREAS);
            $('profile-areas').value = kept.join(', ');
            $('radius-results').hidden = true;
            const added = kept.length - new Set(current).size;
            status(`${added > 0 ? `Added ${added} ${added === 1 ? 'district' : 'districts'}.` : 'Those districts were already in your areas.'}${merged.length > MAX_AREAS ? ` You can cover up to ${MAX_AREAS}, so the furthest were left out.` : ''} Save your profile to keep the changes.`);
            $('profile-areas').focus();
          });
        })();

        $('ready').addEventListener('submit', async event => {
          const form = event.target.closest('[data-credential]');
          if (!form) return;
          event.preventDefault();
          const errorEl = form.querySelector('[data-cred-error]');
          const errors = { 'bad-reference': 'Please check that number. It doesn’t match the format for this register.', 'bad-scheme': 'Please choose your scheme.', 'bad-expiry': 'Please add the date it’s valid until.' };
          const data = Object.fromEntries(new FormData(form));
          const button = form.querySelector('button[type=submit]');
          button.disabled = true;
          try {
            profile = await profileRequest('POST', { type: form.dataset.credential, ...data });
            renderProfile();
          } catch (error) {
            errorEl.textContent = errors[error.data && error.data.error] || 'That didn’t save. Please try again.';
            button.disabled = false;
          }
        });

        $('ready').addEventListener('click', async event => {
          const remove = event.target.closest('[data-remove-credential]');
          if (!remove) return;
          remove.disabled = true;
          try { profile = await profileRequest('DELETE', null, '?type=' + encodeURIComponent(remove.dataset.removeCredential)); renderProfile(); }
          catch { remove.disabled = false; }
        });

        // ---------- Jobs for you ----------
        let jobs = [];
        const jobsStatus = text => { $('jobs-status').textContent = text; };
        const JOB_STATE = {
          sent: ['New', 'is-clear'],
          quoted: ['Quote sent', 'is-clear'],
          awaiting_fee: ['Chosen: approve the fee', 'is-ask'],
          chosen: ['You were chosen', 'is-clear'],
          lost: ['Customer chose someone else', ''],
          declined: ['Declined', ''],
          unavailable: ['Not completed', ''],
        };
        const fmtDate = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

        // The customer's steps for this job, as they marked them. Read-only: the record is the customer's to write.
        function jobSteps(job) {
          const m = job.milestones || {};
          const legacy = job.outcome === 'went_ahead' && !m.finishedAt;
          const steps = [
            ['In touch', m.inTouchAt ? fmtDate(m.inTouchAt) : ''],
            ['Start day agreed', m.startOn ? fmtDate(m.startOn) : legacy ? 'Done' : ''],
            ['Work started', m.startedAt ? fmtDate(m.startedAt) : legacy ? 'Done' : ''],
            ['Finished', m.finishedAt ? `${fmtDate(m.finishedAt)} · price ${m.priceAsAgreed ? 'as agreed' : 'changed'} · work ${m.workAsAgreed ? 'as agreed' : 'not as agreed'}` : legacy ? 'The customer said it went ahead' : ''],
          ];
          const next = steps.findIndex(([, done]) => !done);
          const putRight = m.finishedAt && !(m.priceAsAgreed && m.workAsAgreed)
            ? `<p class="notice is-ask">The customer said ${!m.priceAsAgreed && !m.workAsAgreed ? 'the price changed and the work wasn’t as agreed' : !m.priceAsAgreed ? 'the price changed from what was agreed' : 'the work wasn’t done as agreed'}. Get in touch to put it right: a quick fix keeps your record strong.</p>`
            : '';
          return `<div class="divider">
            <p class="small">The customer’s steps for this job</p>
            <ol class="stack gap-1">${steps.map(([label, done], i) => `<li class="step-line"${i === next ? ' aria-current="step"' : ''}>
              <span aria-hidden="true" class="dot ${done ? 'is-done' : i === next ? 'is-next' : ''}"></span>
              <p class="${done ? '' : 'muted'}"><span class="sr-only">${done ? 'Done: ' : i === next ? 'Next: ' : 'Later: '}</span>${esc(label)}${done ? `<span class="muted"> · ${esc(done)}</span>` : ''}</p>
            </li>`).join('')}</ol>
            ${next === 1 ? '<p class="small">Agree a start day with the customer. They add it here and get a reminder that morning.</p>' : ''}
            ${putRight}
          </div>`;
        }

        function jobCard(job) {
          const [label, tone] = JOB_STATE[job.status] || [job.status, ''];
          const facts = [job.remedial && ['Fixing earlier work', 'The customer says this is putting right work someone else did. Worth seeing it before you price.'], job.timing && ['Timing', job.timing], job.range && ['Price guide', `£${job.range[0]} – £${job.range[1]}`], job.scope && ['Details', job.scope], job.access && ['Access', job.access]].filter(Boolean);
          const open = (job.status === 'sent' || job.status === 'quoted') && job.briefStatus === 'open';
          const quoteForm = open ? `<form data-quote="${job.id}" class="grid-2 divider" novalidate>
              <div><label class="small block" for="q-price-${job.id}">Your price (£)</label><input id="q-price-${job.id}" name="price" type="number" inputmode="decimal" min="1" max="100000" step="1" required value="${job.quote ? job.quote.pence / 100 : ''}" class="tabular ${inputClass}"></div>
              <div><label class="small block" for="q-when-${job.id}">When you could do it</label><input id="q-when-${job.id}" name="availability" maxlength="120" placeholder="Thursday morning" value="${job.quote && job.quote.availability ? esc(job.quote.availability) : ''}" class="${inputClass}"></div>
              <div class="span-all"><label class="small block" for="q-msg-${job.id}">What’s included</label><textarea id="q-msg-${job.id}" name="message" rows="3" maxlength="1000" required class="${inputClass}">${job.quote ? esc(job.quote.message) : ''}</textarea>
                <p class="muted">Phone numbers, emails and websites are removed automatically. You’ll get the customer’s details the moment they choose you.</p></div>
              <p data-quote-error class="text-serious small hide-empty span-all"></p>
              <div class="row span-all">
                <button type="submit" class="btn btn-main btn-sm grow">${job.quote ? 'Update quote' : 'Send quote'}</button>
                <button type="button" data-decline="${job.id}" class="btn btn-secondary btn-sm">Not for me</button>
              </div>
            </form>` : '';
          const sentQuote = !open && job.quote ? `<p class="small divider">Your quote: <span class="tabular">${pence(job.quote.pence)}</span>${job.quote.availability ? ' · ' + esc(job.quote.availability) : ''}</p>` : '';
          const customer = job.customer ? `<div class="notice is-info">
              <p class="small">Your customer</p>
              <p >${esc(job.customer.name)}</p>
              <p >${esc(job.customer.address || job.customer.location)}</p>
              <div class="row">
                <a href="tel:${esc(job.customer.phone)}" class="btn btn-main btn-sm"><i data-lucide="phone" class="icon"></i>${esc(ukPhone(job.customer.phone))}</a>
                <a href="mailto:${esc(job.customer.email)}" class="btn btn-secondary btn-sm"><i data-lucide="mail" class="icon"></i>Email</a>
              </div>
              ${job.inTouch ? jobSteps(job)
                : job.canReportNoReply ? `<button type="button" data-no-reply="${job.id}" class="btn btn-secondary btn-sm">They haven’t replied: refund my fee</button>`
                : job.outcome === 'no_reply' ? '<p class="small">Match fee refunded because the customer didn’t reply.</p>'
                : job.noReplyFrom ? `<p class="small">If they haven’t replied by ${esc(fmtDate(job.noReplyFrom))}, you can ask for your match fee back here.</p>` : ''}
            </div>` : '';
          const approve = job.status === 'awaiting_fee' ? `<p class="notice is-ask">The customer chose you, but your bank asked you to approve the match fee. Approve it under Match fees above and their details appear here straight away.</p>` : '';
          return `<li class="card card-tight">
            <div class="row-between">
              <p class="small">${esc(job.service)} · ${esc(job.area)}</p>
              <span class="badge ${tone}">${esc(label)}</span>
            </div>
            <h3 class="h4">${esc(job.title)}</h3>
            <p class="pre-line">${esc(job.job)}</p>
            ${facts.length ? `<dl class="grid-2">${facts.map(([k, v]) => `<div><dt class="muted">${esc(k)}</dt><dd class="pre-line">${esc(v)}</dd></div>`).join('')}</dl>` : ''}
            ${job.media && job.media.length ? `<div ><p class="small">From the customer (${job.media.length})</p><ul class="grid-2">${job.media.map((m, i) => `<li >${m.type === 'video' ? `<video src="${esc(m.url)}" controls preload="metadata" playsinline class="video" aria-label="Customer video ${i + 1}"></video>` : `<a href="${esc(m.url)}" target="_blank" rel="noopener"><img src="${esc(m.url)}" alt="Customer photo ${i + 1} of the job" loading="lazy" class="video"></a>`}</li>`).join('')}</ul></div>` : ''}
            ${job.requirements.length ? `<p class="row">Needs: ${job.requirements.map(r => `<span class="badge">${esc(r)}</span>`).join('')}</p>` : ''}
            ${quoteForm}${sentQuote}${approve}${customer}
          </li>`;
        }

        // The top card, from real jobs only: briefs waiting for a quote, and the value of quotes customers chose
        // this calendar month.
        function renderHero() {
          const waitingForQuote = jobs.filter(j => j.status === 'sent' && j.briefStatus === 'open').length;
          const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
          const won = jobs.filter(j => j.status === 'chosen' && j.quote && j.chosenAt && new Date(j.chosenAt).getTime() >= monthStart).reduce((sum, j) => sum + j.quote.pence / 100, 0);
          $('hero-figure').textContent = String(waitingForQuote);
          $('hero-label').textContent = waitingForQuote === 1 ? 'Job waiting for your quote' : 'Jobs waiting for your quote';
          tween($('booked-figure'), won);
          if (profile && !profile.ready && !jobs.length) {
            $('hero-note').innerHTML = 'Finish getting ready below, and briefs that match your trade and areas start arriving here.';
          }
        }

        function renderJobs() {
          renderHero();
          const active = jobs.filter(j => ['sent', 'quoted', 'awaiting_fee', 'chosen'].includes(j.status));
          const past = jobs.filter(j => !active.includes(j));
          const newCount = jobs.filter(j => j.status === 'sent').length;
          $('jobs-count').textContent = jobs.length ? `${newCount} new · ${jobs.filter(j => j.status === 'chosen').length} chosen` : '';
          $('jobs-empty').hidden = jobs.length > 0;
          $('jobs-empty').textContent = profile && !profile.ready
            ? 'No jobs yet. Once you’re ready below, briefs that match your trade, areas and credentials arrive here, with an email to let you know.'
            : 'No jobs yet. New briefs that match your trade, areas and credentials arrive here, with an email to let you know.';
          $('jobs-list').innerHTML = [...active, ...past.slice(0, 5)].map(jobCard).join('');
          icons();
        }

        async function loadJobs() {
          try {
            const res = await fetch('/api/trade/jobs', { credentials: 'same-origin', cache: 'no-store' });
            jobs = res.ok ? (await res.json()).jobs : [];
          } catch { jobs = []; }
          renderJobs();
        }

        async function jobsRequest(body) {
          const res = await fetch('/api/trade/jobs', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw Object.assign(new Error(data.error || 'failed'), { data });
          return data;
        }

        $('jobs').addEventListener('submit', async event => {
          const form = event.target.closest('[data-quote]');
          if (!form) return;
          event.preventDefault();
          const data = Object.fromEntries(new FormData(form));
          const errors = { 'bad-price': 'Please enter your price in pounds.', 'bad-message': 'Please say what’s included, in a sentence or two.', 'not-open': 'This job is no longer open for quotes.' };
          const button = form.querySelector('button[type=submit]');
          button.disabled = true;
          try {
            const result = await jobsRequest({ action: 'quote', matchId: Number(form.dataset.quote), price: Number(data.price), message: data.message, availability: data.availability });
            jobs = result.jobs;
            renderJobs();
            jobsStatus(result.result.removed ? 'Quote sent. We removed contact details from it: the customer gets yours when they choose you.' : 'Quote sent. We’ll email you if the customer chooses you.');
          } catch (error) {
            form.querySelector('[data-quote-error]').textContent = errors[error.data && error.data.error] || 'That didn’t send. Please try again.';
            button.disabled = false;
          }
        });

        $('jobs').addEventListener('click', async event => {
          const decline = event.target.closest('[data-decline]');
          const noReply = event.target.closest('[data-no-reply]');
          const target = decline || noReply;
          if (!target) return;
          target.disabled = true;
          try {
            const result = await jobsRequest({ action: decline ? 'decline' : 'no-reply', matchId: Number((decline || noReply).dataset.decline || noReply.dataset.noReply) });
            jobs = result.jobs;
            renderJobs();
            jobsStatus(decline ? 'Job declined. It won’t count against you.' : 'Your match fee has been refunded.');
            if (noReply) loadBilling();
          } catch (error) {
            jobsStatus(error.data && error.data.error === 'not-eligible' ? 'That job can’t be refunded: the customer says you’re in touch, or it’s too early or too late.' : 'That didn’t work. Please try again.');
            target.disabled = false;
          }
        });

        function show(account, user) {
          settings = account;
          const first = String(user.name || '').trim().split(/\s+/)[0];
          const hour = new Date().getHours();
          const greeting = hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening';
          $('trade-title').textContent = first ? `${greeting}, ${first}.` : `${greeting}.`;
          $('trade-business').textContent = `${account.businessName} · ${account.tradeType}`;
          document.title = `${account.businessName}: your dashboard | Hobwell`;
          data = example(account.businessName);
          try { sessionStorage.setItem('hobwell:kind', 'trade'); } catch {}
          $('trade-loading').hidden = true;
          $('trade-setup').hidden = true;
          $('trade').hidden = false;
          showInstall();
          setUpNotify();
          renderAll();
          // Email links point at a section (#jobs, #record); it only exists to scroll to once the dashboard is shown.
          if (/^#[\w-]+$/.test(location.hash)) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
          renderRecord(account);
          loadBilling();
          loadProfile().then(loadJobs);
          loadCustomers();
          loadQuoteLinks();
          loadSlots();
          loadSignoffs();
        }

        // Put Hobwell on the home screen. Chrome and Android offer a one-tap install; iPhone Safari has no install
        // button, so it shows the Share → Add to Home Screen steps. Never shown once installed or dismissed.
        let installPrompt = null;
        const INSTALL_DISMISSED = 'hobwell:install-dismissed';
        const runningAsApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
        function showInstall() {
          let dismissed = false;
          try { dismissed = Boolean(localStorage.getItem(INSTALL_DISMISSED)); } catch {}
          if (runningAsApp() || dismissed || $('trade').hidden) return;
          const iPhone = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);
          if (installPrompt) $('install-button').hidden = false;
          else if (iPhone) $('install-text').textContent = 'Tap the Share button, then “Add to Home Screen”. Your jobs and quotes then open in one tap, full screen like an app.';
          else return;
          $('install-app').hidden = false;
          icons();
        }
        addEventListener('beforeinstallprompt', event => {
          event.preventDefault();
          installPrompt = event;
          showInstall();
        });
        addEventListener('appinstalled', () => { $('install-app').hidden = true; });
        $('install-button').addEventListener('click', async () => {
          if (!installPrompt) return;
          installPrompt.prompt();
          await installPrompt.userChoice.catch(() => null);
          installPrompt = null;
          $('install-app').hidden = true;
        });
        $('install-dismiss').addEventListener('click', () => {
          try { localStorage.setItem(INSTALL_DISMISSED, '1'); } catch {}
          $('install-app').hidden = true;
        });

        // New jobs on WhatsApp (lib/whatsapp.ts), to the mobile number on their profile. Hidden until it's switched on.
        const showWhatsapp = state => {
          $('whatsapp-app').hidden = false;
          const button = $('whatsapp-button');
          button.disabled = false;
          if (!state.mobile) {
            button.hidden = true;
            $('whatsapp-status').textContent = 'Add a UK mobile number to your profile first, then come back here.';
            return;
          }
          button.hidden = false;
          button.textContent = state.on ? 'Turn off' : 'Turn on';
          button.dataset.on = state.on ? '1' : '';
          $('whatsapp-status').textContent = state.on ? 'On, to ' + state.number + '.' : 'Messages go to ' + state.number + ', the number on your profile.';
        };
        fetch('/api/trade/whatsapp', { credentials: 'same-origin', cache: 'no-store' })
          .then(r => (r.ok ? r.json() : null))
          .then(state => { if (state?.ready) showWhatsapp(state); })
          .catch(() => {});
        $('whatsapp-button').addEventListener('click', async () => {
          const button = $('whatsapp-button');
          const turningOff = button.dataset.on === '1';
          button.disabled = true;
          try {
            const res = await fetch('/api/trade/whatsapp', { method: turningOff ? 'DELETE' : 'POST', credentials: 'same-origin' });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error);
            const fresh = await (await fetch('/api/trade/whatsapp', { credentials: 'same-origin', cache: 'no-store' })).json();
            showWhatsapp(fresh);
            window.va?.('event', { name: turningOff ? 'WhatsApp updates off' : 'WhatsApp updates on' });
          } catch (error) {
            button.disabled = false;
            $('whatsapp-status').textContent = error?.message === 'not-a-mobile' ? 'That profile number isn’t a UK mobile, so WhatsApp can’t reach it.' : 'That didn’t work. Please try again.';
          }
        });

        // New job notifications on this phone (lib/push.ts). Each device opts in separately; iPhone needs Hobwell on the
        // home screen first, because iOS only allows notifications for apps added there.
        const pushSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
        const keyBytes = key => {
          const raw = atob((key + '='.repeat((4 - (key.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
          return Uint8Array.from(raw, ch => ch.charCodeAt(0));
        };
        let pushKey = null;
        function renderNotify(on, text) {
          $('notify-button').hidden = false;
          $('notify-button').disabled = false;
          $('notify-button').textContent = on ? 'Turn off' : 'Turn on';
          $('notify-button').dataset.on = on ? '1' : '';
          $('notify-status').textContent = text ?? (on ? 'On for this phone.' : '');
        }
        async function setUpNotify() {
          const iPhone = /iphone|ipad|ipod/i.test(navigator.userAgent);
          if (!pushSupported) {
            if (iPhone && !runningAsApp()) {
              $('notify-text').textContent = 'Add Hobwell to your home screen first (Share, then Add to Home Screen), then open it from there to turn on new-job notifications.';
              $('notify-app').hidden = false;
              icons();
            }
            return;
          }
          try {
            const reg = await navigator.serviceWorker.ready;
            const sub = await reg.pushManager.getSubscription();
            const res = await fetch('/api/trade/push' + (sub ? '?endpoint=' + encodeURIComponent(sub.endpoint) : ''), { credentials: 'same-origin', cache: 'no-store' });
            if (!res.ok) return;
            const state = await res.json();
            if (!state.ready || !state.publicKey) return;
            pushKey = state.publicKey;
            $('notify-app').hidden = false;
            icons();
            if (Notification.permission === 'denied') {
              $('notify-button').hidden = true;
              $('notify-status').textContent = 'Notifications are blocked for Hobwell in this phone’s settings.';
              return;
            }
            renderNotify(Boolean(sub && state.on));
          } catch {}
        }
        $('notify-button').addEventListener('click', async () => {
          const button = $('notify-button');
          button.disabled = true;
          try {
            const reg = await navigator.serviceWorker.ready;
            if (button.dataset.on) {
              const sub = await reg.pushManager.getSubscription();
              if (sub) {
                await fetch('/api/trade/push', { method: 'DELETE', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
                await sub.unsubscribe();
              }
              renderNotify(false, 'Off for this phone.');
              return;
            }
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
              renderNotify(false, permission === 'denied' ? 'Notifications are blocked for Hobwell in this phone’s settings.' : 'Not turned on.');
              return;
            }
            const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(pushKey) }));
            const res = await fetch('/api/trade/push', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON() }) });
            if (!res.ok) throw new Error();
            renderNotify(true);
          } catch {
            renderNotify(false, 'That didn’t work. Please try again.');
          }
        });

        // Quote links: quotes sent to the business's own customers, which count on its record once confirmed.
        const QUOTE_STATE = {
          sent: ['Sent', 'is-clear'],
          pending_accept: ['Customer confirming', 'is-ask'],
          accepted: ['Accepted', 'is-clear'],
          done: ['Waiting for the customer to confirm', 'is-ask'],
          confirmed: ['Confirmed: counts on your record', 'is-clear'],
          problem: ['Customer reported a problem', 'is-serious'],
          withdrawn: ['Withdrawn', ''],
          expired: ['Expired', ''],
        };
        const QUOTE_ERRORS = {
          'identity-not-verified': 'Quote links need your ID check verified first, so customers can see who you are.',
          'bad-title': 'Add a short description of the job.',
          'bad-price': 'Enter a price between £1 and £100,000.',
          'rate-limited': 'You’ve created a lot of quotes today. Try again tomorrow.',
          'bad-visit-date': 'Pick a visit day between today and 60 days from now.',
          'bad-area': 'Enter the postcode district, like HP13.',
          'not-accepted': 'The customer needs to accept the quote first.',
        };
        // Neighbour links: once accepted, set the visit day and district, and any neighbour discount of your own.
        const visitDay = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' });
        const fieldClass = '';
        function visitBlock(q) {
          if (!['accepted', 'done', 'confirmed'].includes(q.status)) return '';
          const v = q.visit;
          const today = new Date().toISOString().slice(0, 10);
          const neighbours = q.neighbours.length
            ? `<ul class="stack gap-1">${q.neighbours.map(n => `<li class="notice is-info"><span class="block">${esc(n.name)} · ${esc(n.postcode)}</span><span class="muted block"><a href="mailto:${esc(n.email)}" class="link">${esc(n.email)}</a>${n.phone ? ` · <a href="tel:${esc(n.phone)}" >${esc(n.phone)}</a>` : ''}</span>${n.note ? `<span class="muted block">“${esc(n.note)}”</span>` : ''}</li>`).join('')}</ul>`
            : '';
          const summary = v
            ? `<p >Visit ${esc(visitDay(v.on))} in ${esc(v.area)}${v.discount ? ` · ${v.discount}% off for neighbours` : ''} · ${q.neighbours.length} neighbour request${q.neighbours.length === 1 ? '' : 's'}${v.sharePath ? ` · <a href="${esc(v.sharePath)}" target="_blank" rel="noopener" class="link">see the neighbour page</a>` : ''}</p>`
            : `<p class="small">Set the visit day to give your customer a link for their neighbours. They can ask you to call in the same day.</p>`;
          const form = q.status === 'accepted'
            ? `<form data-visit-form="${esc(q.id)}" class="grid-2" novalidate>
                <label class="small">Visit day<input name="visitOn" type="date" required min="${today}" value="${esc(v ? v.on : '')}" class="${fieldClass}"></label>
                <label class="small">District<input name="visitArea" type="text" required maxlength="5" placeholder="HP13" value="${esc(v ? v.area : '')}" class="${fieldClass}"></label>
                <label class="small">Neighbour offer<select name="discount" class="${fieldClass}">${[0, 5, 10, 15, 20].map(d => `<option value="${d}"${(v ? v.discount : 0) === d ? ' selected' : ''}>${d ? d + '% off' : 'No discount'}</option>`).join('')}</select></label>
                <button type="submit" class="btn btn-secondary btn-sm">${v ? 'Update visit' : 'Set visit'}</button>
                <p data-visit-status class="small span-all" role="status"></p>
              </form>`
            : '';
          return `<div class="stack gap-1 divider">${summary}${form}${neighbours}</div>`;
        }
        // Free invoices and receipts for accepted quotes (lib/invoices.ts). The business's address, VAT number and
        // payment details are pre-filled from its last invoice.
        let lastInvoiceDetails = null;
        const INVOICE_ERRORS = { 'bad-business-address': 'Add your business address: it has to be on the invoice.', 'bad-vat-number': 'Check the VAT number: 9 digits, with or without GB.', 'bad-amount': 'Enter an amount between £1 and £100,000.', 'bad-deposit': 'The deposit has to be less than the total.', 'already-invoiced': 'This job already has an invoice. Cancel it first to send a new one.', 'not-accepted': 'You can invoice once the customer has accepted the quote.', 'rate-limited': 'Too many invoices just now. Try again in a while.' };
        const PAID_METHODS = ['Bank transfer', 'Card', 'Cash', 'Cheque', 'Other'];
        function invoiceBlock(q) {
          if (!['accepted', 'done', 'confirmed', 'problem'].includes(q.status)) return '';
          const inv = q.invoice;
          const quietButton = 'btn btn-secondary btn-sm';
          if (inv) {
            const state = inv.status === 'paid' ? `Paid ${esc(shortDay(inv.paidAt))}` : `Due ${esc(shortDay(inv.dueOn))}`;
            const actions = inv.status === 'issued'
              ? `<label class="sr-only" for="paid-${esc(inv.id)}">How you were paid</label>
                 <select id="paid-${esc(inv.id)}" data-invoice-method >${PAID_METHODS.map(m => `<option>${m}</option>`).join('')}</select>
                 <button type="button" data-invoice-action="paid" data-invoice-id="${esc(inv.id)}" class="btn btn-main btn-sm"><i data-lucide="check" class="icon"></i>Mark paid and send receipt</button>
                 <button type="button" data-invoice-action="void" data-invoice-id="${esc(inv.id)}" class="muted ${quietButton}">Cancel invoice</button>`
              : '';
            return `<div class="stack gap-1 divider">
                <p ><i data-lucide="receipt" class="icon"></i>Invoice ${esc(inv.number)} · ${esc(pence(inv.amountPence))} · ${state} · <a href="/i/${encodeURIComponent(inv.id)}" target="_blank" rel="noopener" class="link">${inv.status === 'paid' ? 'see the receipt' : 'see the invoice'}</a></p>
                ${actions ? `<div class="row">${actions}</div>` : ''}
                <p data-invoice-status class="small" role="status"></p>
              </div>`;
          }
          const last = lastInvoiceDetails || {};
          const id = esc(q.id);
          return `<details class="divider">
              <summary class="row"><i data-lucide="receipt" class="icon"></i>Create a free invoice</summary>
              <form data-invoice-form="${id}" class="grid-2" novalidate>
                <label class="small span-all">Your business address<textarea name="businessAddress" required rows="2" maxlength="300" class="${fieldClass}">${esc(last.businessAddress || '')}</textarea></label>
                <label class="small">Customer name (optional)<input name="customerName" maxlength="100" class="${fieldClass}"></label>
                <label class="small">VAT number (only if VAT-registered)<input name="vatNumber" maxlength="20" placeholder="GB123456789" value="${esc(last.vatNumber || '')}" class="${fieldClass}"></label>
                <label class="small span-all">Customer address (optional)<textarea name="customerAddress" rows="2" maxlength="300" class="${fieldClass}"></textarea></label>
                <label class="small">Amount, £ (${q.includesVat ? 'including VAT, if you charge it' : 'before VAT'})<input name="amount" type="number" min="1" max="100000" step="0.01" required value="${esc((q.pricePence / 100).toFixed(2))}" class="${fieldClass}"></label>
                <label class="small">Deposit already paid, £<input name="deposit" type="number" min="0" step="0.01" placeholder="0" class="${fieldClass}"></label>
                <label class="small">Payment due<select name="dueDays" class="${fieldClass}"><option value="0">On receipt</option><option value="7">In 7 days</option><option value="14" selected>In 14 days</option><option value="30">In 30 days</option></select></label>
                <label class="small span-all">How to pay you (bank details, or "cash on completion")<textarea name="paymentDetails" rows="3" maxlength="500" placeholder="Sort code 00-00-00, account 12345678, name J Smith Plumbing" class="${fieldClass}">${esc(last.paymentDetails || '')}</textarea></label>
                <div class="row span-all">
                  <button type="submit" class="btn btn-main btn-sm"><i data-lucide="send" class="icon"></i>Send invoice to ${esc(q.customerEmail || 'your customer')}</button>
                  <p data-invoice-status class="small" role="status"></p>
                </div>
              </form>
            </details>`;
        }
        function renderQuoteLinks(quotes) {
          $('quote-links-list').innerHTML = quotes.map(q => {
            const [label, tone] = QUOTE_STATE[q.status] || QUOTE_STATE.sent;
            const url = `${location.origin}/q/${encodeURIComponent(q.id)}`;
            const open = ['sent', 'pending_accept', 'accepted'].includes(q.status);
            return `<li class="card card-tight stack gap-1">
              <div class="row-between">
                <span class="min-w-0"><span class="block">${esc(q.title)}</span><span class="small block">${esc(pence(q.pricePence))} · valid until ${esc(q.validUntil)}${q.customerEmail ? ` · <a href="mailto:${esc(q.customerEmail)}" class="link">${esc(q.customerEmail)}</a>` : ''}</span></span>
                <span class="badge ${tone}">${esc(label)}</span>
              </div>
              <div class="row">
                <input type="text" readonly value="${esc(url)}" aria-label="Quote link for ${esc(q.title)}" class="min-w-0 grow">
                <button type="button" data-quote-copy="${esc(url)}" class="btn btn-secondary btn-sm"><i data-lucide="copy" class="icon"></i>Copy</button>
                <a href="/q/${encodeURIComponent(q.id)}/pdf?download" class="btn btn-secondary btn-sm"><i data-lucide="file-down" class="icon"></i>PDF</a>
                ${q.status === 'accepted' ? `<button type="button" data-quote-action="done" data-quote-id="${esc(q.id)}" class="btn btn-main btn-sm"><i data-lucide="check" class="icon"></i>Mark job done</button>` : ''}
                ${open ? `<button type="button" data-quote-action="withdraw" data-quote-id="${esc(q.id)}" class="btn btn-secondary btn-sm">Withdraw</button>` : ''}
              </div>${visitBlock(q)}${invoiceBlock(q)}
            </li>`;
          }).join('');
          icons();
        }
        // Scope locks and work records (lib/signoffs.ts). The customer's email is never shown here.
        const SIGNOFF_STATE = {
          'awaiting-lock': ['Waiting for the customer to lock', ''],
          locked: ['Locked by the customer', 'is-clear'],
          'awaiting-signoff': ['Waiting for sign-off', ''],
          signed: ['Signed off', 'is-clear'],
          problem: ['Problem reported', 'is-ask'],
          'put-right': ['Put right', 'is-clear'],
        };
        const BUSINESS_TAGS = ['Clear about what they wanted', 'Easy to reach', 'Paid on time', 'Changed the scope', 'Access was difficult', 'Paid late'];
        const SIGNOFF_ERRORS = { 'bad-materials': 'Materials can’t be more than the whole price.', 'bad-title': 'Add a short description of the job.', 'bad-date': 'Pick the day you finished, within the last year.', 'bad-dates': 'Check the dates: the finish date can’t be before the start.', 'bad-price': 'Enter a price between £1 and £1,000,000.', 'price-needed': 'A scope lock needs a fixed price.', 'bad-area': 'Enter a postcode district like HP13, or leave it blank.', 'not-a-trade-account': 'Set up your business details first.', 'rate-limited': 'You’ve created a lot of links today. Try again tomorrow.' };
        const shortDay = iso => new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' });
        const soStage = () => document.querySelector('input[name="so-stage"]:checked').value;
        function syncStage() {
          const stage = soStage();
          document.querySelectorAll('#signoff-form [data-stage]').forEach(el => { el.hidden = el.dataset.stage !== stage; });
          $('so-submit-label').textContent = stage === 'before' ? 'Create scope lock link' : 'Create sign-off link';
          $('so-price').required = stage === 'before';
        }
        document.querySelectorAll('input[name="so-stage"]').forEach(el => el.addEventListener('change', syncStage));
        syncStage();
        function signoffRow(s) {
          const [label, tone] = SIGNOFF_STATE[s.stage] || SIGNOFF_STATE['awaiting-lock'];
          const url = location.origin + '/lock/' + encodeURIComponent(s.id);
          const ask = s.completedOn ? 'Could you sign off the work here? It gives you a dated record' + (s.warrantyUntil ? ' and your warranty until ' + shortDay(s.warrantyUntil) : '') : 'Here’s what we agreed. Could you lock it in here so we both have it in writing?';
          const share = 'https://wa.me/?text=' + encodeURIComponent(ask + ': ' + url);
          const meta = [s.completedOn ? 'Finished ' + shortDay(s.completedOn) : s.targetOn ? 'Due ' + shortDay(s.targetOn) : null, s.pricePence ? pence(s.pricePence) : null, s.warrantyUntil ? 'Warranty to ' + shortDay(s.warrantyUntil) : s.warrantyMonths ? s.warrantyMonths + '-month warranty' : null].filter(Boolean).join(' · ');
          const answers = s.signedAt ? [s.promiseKept ? 'Done as agreed' : 'Not done as agreed', s.priceKept === true ? 'price held' : s.priceKept === false ? 'price changed' : null, s.isPublic ? 'published' : 'not published'].filter(Boolean).join(' · ') : '';
          const fb = s.customerFeedback && (s.customerFeedback.tags.length || s.customerFeedback.note) ? `<p class="notice is-info"><span class="muted">Private feedback, could have gone better:</span> ${esc([...s.customerFeedback.tags, s.customerFeedback.note].filter(Boolean).join(' · '))}</p>` : '';
          const mine = s.businessFeedback || { tags: [], note: '' };
          const noteForm = s.completedOn ? `<details class="card card-tight"><summary class="link small">Private note about this customer${mine.tags.length || mine.note ? ' (saved)' : ''}</summary>
              <form data-signoff-feedback="${esc(s.id)}" class="stack gap-1">
                <div class="row">${BUSINESS_TAGS.map(t => `<label class="choice"><input type="checkbox" name="tags" value="${esc(t)}" ${mine.tags.includes(t) ? 'checked' : ''} class="sr-only">${esc(t)}</label>`).join('')}</div>
                <label class="sr-only" for="fb-${esc(s.id)}">Note</label><textarea id="fb-${esc(s.id)}" name="note" rows="2" maxlength="1000" placeholder="How was the customer to work with?" >${esc(mine.note || '')}</textarea>
                <p class="small">Only you see this. Never public or shared with other businesses. The customer is told businesses can keep a note, and can ask Hobwell for a copy, so keep it factual and fair.</p>
                <button type="submit" class="btn btn-secondary btn-sm">Save note</button>
              </form></details>` : '';
          const replyForm = s.signedAt && s.isPublic ? `<details class="card card-tight"${s.reply ? '' : (s.promiseKept ? '' : ' open')}><summary class="link small">${s.reply ? 'Your public reply (posted ' + esc(shortDay(s.reply.at)) + ')' : 'Reply publicly to this record'}</summary>
              <form data-signoff-reply="${esc(s.id)}" class="stack gap-1">
                <label class="sr-only" for="rp-${esc(s.id)}">Public reply</label>
                <textarea id="rp-${esc(s.id)}" name="text" rows="3" maxlength="500" placeholder="${s.promiseKept ? 'Thanks for having us.' : 'What happened, and what you did or will do about it.'}" >${esc(s.reply?.text || '')}</textarea>
                <p class="small">Shown beside the record on your check page and the homepage, and emailed to the customer. Keep it factual and polite. Don’t include names, email addresses, phone numbers or addresses. <span data-reply-count>${(s.reply?.text || '').length}</span>/500</p>
                <div class="row"><button type="submit" class="btn btn-main btn-sm">${s.reply ? 'Update reply' : 'Post reply'}</button>${s.reply ? `<button type="button" data-reply-remove="${esc(s.id)}" class="btn btn-secondary btn-sm">Remove reply</button>` : ''}<p data-reply-status role="status" class="muted"></p></div>
              </form></details>` : '';
          return `<li class="card card-tight stack gap-1">
              <div class="row-between">
                <span class="min-w-0"><span class="block">${esc(s.title)}</span><span class="small block">${esc(meta)}</span>${answers ? `<span class="small block">${esc(answers)}</span>` : ''}</span>
                <span class="badge ${tone}">${esc(label)}</span>
              </div>
              ${s.stage === 'problem' ? `<p class="notice is-ask">Reported ${esc(shortDay(s.problemAt))}: “${esc(s.problemNote || '')}”. Their email is in the message we sent you.</p>` : ''}
              ${s.stage === 'awaiting-signoff' && s.completedOn ? (() => {
                const days = Math.max(0, Math.round((Date.now() - Date.parse(s.completedOn + 'T12:00:00Z')) / 86400000));
                return `<p class="notice is-info stack gap-1"><i data-lucide="send" class="icon" aria-hidden="true"></i><span>${days >= 3 ? `Finished ${days} days ago and not signed off yet.` : 'Finished.'} Send your customer the sign-off link below: they get a dated record${s.warrantyUntil ? ' and their warranty' : ''}, and a “done as agreed” counts on your public record.</span></p>`;
              })() : ''}
              ${s.materialsPence != null ? `<div class="card card-tight stack gap-1">
                <p >Materials ${pence(s.materialsPence)}${s.materialsAtCost ? ' <span class="muted">at cost</span>' : ''} · ${s.receipts.length ? `${s.receipts.length} receipt${s.receipts.length === 1 ? '' : 's'} shared` : 'no receipts yet'}</p>
                ${s.receipts.length ? `<ul class="stack gap-1">${s.receipts.map(r => `<li class="row-between"><a href="${esc(r.url)}" target="_blank" rel="noopener" class="link">${esc(r.name)}</a><button type="button" data-receipt-remove="${r.id}" data-signoff-id="${esc(s.id)}" class="link small">Remove</button></li>`).join('')}</ul>` : ''}
                ${s.receipts.length < 10 ? `<label class="stack gap-1">Add a receipt (photo or PDF, up to 4 MB)<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" data-receipt-upload="${esc(s.id)}" class="small"></label>` : ''}
                <p class="small">Only you and the customer (through their private link) can open receipts. Cover anything you don’t want to share, like account numbers.</p>
              </div>` : ''}
              ${s.completedOn || s.signedAt ? `<div class="card card-tight stack gap-1" data-cert-box="${esc(s.id)}">
                <p >Certificates · ${s.certificates && s.certificates.length ? `${s.certificates.length} attached` : 'none yet'}</p>
                ${s.certificates && s.certificates.length ? `<ul class="stack gap-1">${s.certificates.map(c => `<li class="row-between"><a href="${esc(c.url)}" target="_blank" rel="noopener" class="link">${esc(c.label)}${c.reference ? ` (ref. ${esc(c.reference)})` : ''}</a><button type="button" data-receipt-remove="${c.id}" data-signoff-id="${esc(s.id)}" class="link small">Remove</button></li>`).join('')}</ul>` : ''}
                ${!s.certificates || s.certificates.length < 6 ? `<div class="grid-2">
                  <label class="stack gap-1">Type<select data-cert-type >${CERT_TYPES.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></label>
                  <label class="stack gap-1">Reference (optional)<input data-cert-ref maxlength="60" ></label>
                </div>
                <label class="stack gap-1">Add the certificate (photo or PDF, up to 4 MB)<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" data-cert-upload="${esc(s.id)}" class="small"></label>` : ''}
                <p class="small">Customers need these when they sell. They go in the customer’s Home Work Pack, and the type and reference are written into the signed receipt. Only you and the customer can open the file.</p>
              </div>` : ''}
              ${s.signedAt ? `<p class="row"><a href="/receipt/${encodeURIComponent(s.id)}" class="link">Signed receipt</a><a href="/receipt/${encodeURIComponent(s.id)}/sticker" class="link">Print a fuse box sticker</a></p>` : ''}
              ${fb}
              <div class="row">
                <input type="text" readonly value="${esc(url)}" aria-label="Link for ${esc(s.title)}" class="min-w-0 grow">
                <button type="button" data-signoff-copy="${esc(url)}" class="btn btn-secondary btn-sm"><i data-lucide="copy" class="icon"></i><span>Copy link</span></button>
                ${s.stage === 'awaiting-lock' || s.stage === 'awaiting-signoff' ? `<a href="${esc(share)}" target="_blank" rel="noopener noreferrer" class="btn btn-main btn-sm"><i data-lucide="message-circle" class="icon"></i>Copy for WhatsApp<span class="sr-only"> (opens in a new tab)</span></a>` : ''}
                ${s.stage === 'awaiting-lock' || s.stage === 'locked' ? `<button type="button" data-signoff-action="finish" data-signoff-id="${esc(s.id)}" class="btn btn-secondary btn-sm"><i data-lucide="hammer" class="icon"></i>Mark work finished</button>` : ''}
                ${s.stage === 'problem' ? `<button type="button" data-signoff-action="put-right" data-signoff-id="${esc(s.id)}" class="btn btn-main btn-sm"><i data-lucide="wrench" class="icon"></i>Mark as put right</button>` : ''}
                ${s.stage === 'awaiting-lock' || (s.stage === 'awaiting-signoff' && !s.lockedAt) ? `<button type="button" data-signoff-action="withdraw" data-signoff-id="${esc(s.id)}" class="btn btn-secondary btn-sm">Withdraw</button>` : ''}
              </div>
              ${replyForm}
              ${noteForm}
            </li>`;
        }
        function renderSignoffs(list) {
          $('signoff-list').innerHTML = list.map(signoffRow).join('');
          icons();
        }
        const CERT_TYPES = [['eic', 'Electrical Installation Certificate (EIC)'], ['meiwc', 'Minor Electrical Installation Works Certificate'], ['eicr', 'Electrical Installation Condition Report (EICR)'], ['gas-safety', 'Gas Safety Record'], ['benchmark', 'Boiler commissioning checklist (Benchmark)'], ['building-regs', 'Building Regulations compliance certificate'], ['building-control', 'Building control completion certificate'], ['fensa', 'FENSA or CERTASS certificate'], ['hetas', 'HETAS certificate'], ['fgas', 'F-Gas installation record'], ['mcs', 'MCS certificate'], ['other', 'Other certificate']];
        // Certificates: picking the file uploads it with the chosen type and reference.
        $('signoff-list').addEventListener('change', async event => {
          const input = event.target.closest('[data-cert-upload]');
          if (!input || !input.files || !input.files[0]) return;
          const file = input.files[0];
          if (file.size > 4 * 1024 * 1024) { alert('That file is over 4 MB. Try a smaller photo or PDF.'); input.value = ''; return; }
          const box = input.closest('[data-cert-box]');
          input.disabled = true;
          const form = new FormData();
          form.append('file', file);
          form.append('type', box.querySelector('[data-cert-type]').value);
          form.append('reference', box.querySelector('[data-cert-ref]').value);
          const res = await fetch(`/api/trade/signoffs/${encodeURIComponent(input.dataset.certUpload)}/certificates`, { method: 'POST', credentials: 'same-origin', body: form }).catch(() => null);
          const body = res ? await res.json().catch(() => ({})) : {};
          if (res && res.ok) renderSignoffs(body.signoffs);
          else { alert(body.error === 'bad-file' ? 'Use a photo (JPEG, PNG, WebP) or a PDF, up to 4 MB.' : body.error === 'bad-reference' ? 'Use only letters, numbers, spaces, dots, dashes and slashes in the reference.' : body.error === 'too-many' ? 'Up to 6 certificates per job.' : 'That didn’t upload. Please try again.'); input.disabled = false; input.value = ''; }
        });
        // Materials receipts: picking a file uploads it straight away.
        $('signoff-list').addEventListener('change', async event => {
          const input = event.target.closest('[data-receipt-upload]');
          if (!input || !input.files || !input.files[0]) return;
          const file = input.files[0];
          if (file.size > 4 * 1024 * 1024) { alert('That file is over 4 MB. Try a smaller photo or PDF.'); input.value = ''; return; }
          input.disabled = true;
          const form = new FormData();
          form.append('file', file);
          const res = await fetch(`/api/trade/signoffs/${encodeURIComponent(input.dataset.receiptUpload)}/receipts`, { method: 'POST', credentials: 'same-origin', body: form }).catch(() => null);
          const body = res ? await res.json().catch(() => ({})) : {};
          if (res && res.ok) renderSignoffs(body.signoffs);
          else { alert(body.error === 'bad-file' ? 'Use a photo (JPEG, PNG, WebP) or a PDF, up to 4 MB.' : body.error === 'too-many' ? 'Up to 10 receipts per record.' : 'That didn’t upload. Please try again.'); input.disabled = false; input.value = ''; }
        });
        async function loadSignoffs() {
          try {
            const res = await fetch('/api/trade/signoffs', { credentials: 'same-origin', cache: 'no-store' });
            renderSignoffs(res.ok ? (await res.json()).signoffs : []);
          } catch { renderSignoffs([]); }
        }
        $('so-date').max = new Date().toISOString().slice(0, 10);
        $('signoff-form').addEventListener('submit', async event => {
          event.preventDefault();
          const submit = event.target.querySelector('button[type=submit]');
          const status = $('so-status');
          const stage = soStage();
          const title = $('so-title').value.trim();
          if (title.length < 3) { status.textContent = SIGNOFF_ERRORS['bad-title']; return; }
          if (stage === 'before' && !$('so-price').value) { status.textContent = SIGNOFF_ERRORS['price-needed']; return; }
          if (stage === 'after' && !$('so-date').value) { status.textContent = SIGNOFF_ERRORS['bad-date']; return; }
          submit.disabled = true;
          status.textContent = 'Creating…';
          try {
            const res = await fetch('/api/trade/signoffs', {
              method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ stage, title, notes: $('so-notes').value.trim(), price: $('so-price').value, materials: $('so-materials').value, materialsAtCost: $('so-at-cost').checked, postcodeArea: $('so-area').value.trim(), startOn: stage === 'before' ? $('so-start').value : '', targetOn: stage === 'before' ? $('so-target').value : '', completedOn: stage === 'after' ? $('so-date').value : '', warrantyMonths: Number($('so-warranty').value) }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(SIGNOFF_ERRORS[body.error] || 'That didn’t work. Please try again.');
            renderSignoffs(body.signoffs);
            event.target.reset();
            syncStage();
            await navigator.clipboard?.writeText(location.origin + body.path).catch(() => {});
            status.textContent = 'Link created and copied. Send it to your customer.';
          } catch (error) { status.textContent = error.message; }
          finally { submit.disabled = false; }
        });
        $('signoff-list').addEventListener('click', async event => {
          const copy = event.target.closest('[data-signoff-copy]');
          if (copy) {
            await navigator.clipboard?.writeText(copy.dataset.signoffCopy).catch(() => {});
            copy.lastChild.textContent = 'Copied';
            setTimeout(() => { copy.lastChild.textContent = 'Copy link'; }, 1500);
            return;
          }
          const remove = event.target.closest('[data-receipt-remove]');
          if (remove) {
            if (!confirm('Remove this file? The customer won’t see it any more.')) return;
            remove.disabled = true;
            const res = await fetch(`/api/trade/signoffs/${encodeURIComponent(remove.dataset.signoffId)}/receipts?file=${encodeURIComponent(remove.dataset.receiptRemove)}`, { method: 'DELETE', credentials: 'same-origin' }).catch(() => null);
            const body = res ? await res.json().catch(() => ({})) : {};
            if (res && res.ok) renderSignoffs(body.signoffs); else remove.disabled = false;
            return;
          }
          const button = event.target.closest('[data-signoff-action]');
          if (!button) return;
          const action = button.dataset.signoffAction;
          if (action === 'withdraw' && !confirm('Withdraw this link? Your customer won’t be able to use it.')) return;
          let parts = '';
          if (action === 'finish') {
            const answer = prompt('Mark the work finished? If the customer locked the scope, they’ll be emailed to sign it off.\n\nParts or materials used (optional, e.g. “Worcester Bosch 4000 30kW, Hive thermostat”). Shown on the job’s signed receipt.', '');
            if (answer === null) return;
            parts = answer.trim().slice(0, 300);
          }
          button.disabled = true;
          try {
            const res = await fetch(`/api/trade/signoffs/${encodeURIComponent(button.dataset.signoffId)}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action === 'finish' ? { action, parts } : { action }) });
            const body = await res.json().catch(() => ({}));
            if (res.ok) renderSignoffs(body.signoffs);
            else button.disabled = false;
          } catch { button.disabled = false; }
        });
        const REPLY_ERRORS = { 'bad-reply': 'Write between 10 and 500 characters.', 'personal-details': 'Take out any email address, phone number or postcode. Replies are public.', 'not-public': 'The customer didn’t publish this record.' };
        async function sendReply(id, text, status) {
          const res = await fetch(`/api/trade/signoffs/${encodeURIComponent(id)}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reply', text }) });
          const body = await res.json().catch(() => ({}));
          if (res.ok) { renderSignoffs(body.signoffs); return; }
          if (status) status.textContent = REPLY_ERRORS[body.error] || 'That didn’t work. Please try again.';
        }
        $('signoff-list').addEventListener('input', event => {
          const box = event.target.closest('[data-signoff-reply] textarea');
          if (box) box.form.querySelector('[data-reply-count]').textContent = box.value.length;
        });
        $('signoff-list').addEventListener('click', async event => {
          const remove = event.target.closest('[data-reply-remove]');
          if (!remove || !confirm('Remove your public reply?')) return;
          remove.disabled = true;
          await sendReply(remove.dataset.replyRemove, '', remove.form.querySelector('[data-reply-status]')).catch(() => {});
          remove.disabled = false;
        });
        $('signoff-list').addEventListener('submit', async event => {
          const reply = event.target.closest('[data-signoff-reply]');
          if (!reply) return;
          event.preventDefault();
          const status = reply.querySelector('[data-reply-status]');
          const text = reply.querySelector('textarea').value.trim();
          if (text.length < 10) { status.textContent = REPLY_ERRORS['bad-reply']; return; }
          const submit = reply.querySelector('button[type=submit]');
          submit.disabled = true;
          status.textContent = 'Posting…';
          try { await sendReply(reply.dataset.signoffReply, text, status); } catch { status.textContent = 'That didn’t work. Please try again.'; }
          submit.disabled = false;
        });
        $('signoff-list').addEventListener('submit', async event => {
          const form = event.target.closest('[data-signoff-feedback]');
          if (!form) return;
          event.preventDefault();
          const submit = form.querySelector('button[type=submit]');
          submit.disabled = true;
          try {
            const res = await fetch(`/api/trade/signoffs/${encodeURIComponent(form.dataset.signoffFeedback)}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'feedback', tags: [...form.querySelectorAll('input[name="tags"]:checked')].map(el => el.value), note: form.querySelector('textarea').value.trim() }) });
            const body = await res.json().catch(() => ({}));
            if (res.ok) renderSignoffs(body.signoffs);
            else submit.disabled = false;
          } catch { submit.disabled = false; }
        });
        if (new URLSearchParams(location.search).get('new') === 'lock') setTimeout(() => $('so-title').focus(), 400);

        // "Got a free day?" (lib/slots.ts): offer a slot in the next week to homeowners with a matching open brief.
        const SLOT_ERRORS = { 'bad-date': 'Pick a day in the next week.', 'too-many-slots': 'You already have three free slots coming up. Withdraw one first.', 'no-services-or-areas': 'Add your services and postcode areas first, so we know who to tell.', 'not-a-trade-account': 'Set up your business details first.', 'rate-limited': 'You’ve offered a lot of slots today. Try again tomorrow.' };
        (() => {
          const select = $('slot-date');
          for (let i = 1; i <= 7; i++) {
            const d = new Date(Date.now() + i * 86400000);
            const iso = d.toISOString().slice(0, 10);
            const label = i === 1 ? `Tomorrow, ${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}` : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
            select.insertAdjacentHTML('beforeend', `<option value="${iso}">${esc(label)}</option>`);
          }
        })();
        function renderSlots(slots) {
          $('slot-list').innerHTML = (slots || []).map(s => `<li class="card card-tight row-between">
              <span >${esc(s.label)}${s.discount ? ` · ${s.discount}% off` : ''} <span class="muted">· ${s.told} homeowner${s.told === 1 ? '' : 's'} told${s.asked ? ` · ${s.asked} asked you to quote` : ''}</span></span>
              <button type="button" data-slot-withdraw="${s.id}" class="link small">Withdraw</button>
            </li>`).join('');
        }
        async function loadSlots() {
          try {
            const res = await fetch('/api/trade/slots', { credentials: 'same-origin', cache: 'no-store' });
            if (res.ok) renderSlots((await res.json()).slots);
          } catch {}
        }
        $('slot-form').addEventListener('submit', async event => {
          event.preventDefault();
          const button = event.target.querySelector('button[type=submit]');
          button.disabled = true;
          $('slot-status').textContent = 'Telling homeowners…';
          try {
            const res = await fetch('/api/trade/slots', {
              method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ onDate: $('slot-date').value, part: $('slot-part').value, discount: Number($('slot-discount').value) }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(SLOT_ERRORS[body.error] || 'That didn’t work. Please try again.');
            renderSlots(body.slots);
            $('slot-status').textContent = body.told
              ? `Done. ${body.told} homeowner${body.told === 1 ? '' : 's'} with an open job for you ${body.told === 1 ? 'has' : 'have'} been told. You’ll get a new-job alert if they ask you to quote.`
              : 'Saved. No homeowner has an open job for you in your areas right now, so nobody was told.';
          } catch (error) { $('slot-status').textContent = error.message; } finally { button.disabled = false; }
        });
        $('slot-list').addEventListener('click', async event => {
          const button = event.target.closest('[data-slot-withdraw]');
          if (!button || !confirm('Withdraw this slot? Homeowners who were told will see it’s gone.')) return;
          button.disabled = true;
          try {
            const res = await fetch(`/api/trade/slots/${encodeURIComponent(button.dataset.slotWithdraw)}`, { method: 'DELETE', credentials: 'same-origin' });
            if (res.ok) renderSlots((await res.json()).slots); else button.disabled = false;
          } catch { button.disabled = false; }
        });

        async function loadQuoteLinks() {
          try {
            const last = await fetch('/api/trade/invoices', { credentials: 'same-origin', cache: 'no-store' }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
            lastInvoiceDetails = last.last || null;
            const res = await fetch('/api/trade/quotes', { credentials: 'same-origin', cache: 'no-store' });
            renderQuoteLinks(res.ok ? (await res.json()).quotes : []);
          } catch { renderQuoteLinks([]); }
        }
        // The clear quote check (clear-quote.js): what the customer's own quote checker would flag, as they type.
        // The price, VAT choice and validity are fields here, so they're always covered.
        const quoteCheckText = () => [$('ql-title').value, $('ql-details').value, $('ql-vat').checked ? 'Price including VAT.' : 'Price plus VAT.', 'Quote valid until the date shown.'].join('\n');
        const renderQuoteChecklist = () => {
          const box = $('ql-checklist');
          if (!window.hobwellClearQuote) { box.hidden = true; return; }
          box.hidden = false;
          if ($('ql-details').value.trim().length < 15) { box.innerHTML = 'Describe what’s included, and we’ll show what your customer’s quote check would flag.'; return; }
          const result = window.hobwellClearQuote(quoteCheckText());
          box.innerHTML = result.clear
            ? '<span class="row"><i data-lucide="badge-check" class="icon"></i>Clear quote: it covers Hobwell’s checklist, and your customer will see that.</span>'
            : '<span class="block">If your customer checks this quote, it would flag:</span><ul class="stack gap-1">' + result.gaps.map(g => '<li>· ' + esc(g.title) + '</li>').join('') + '</ul><span class="small block">Mention them in “What’s included” to make the quote clear.</span>';
          if (window.lucide) lucide.createIcons({ attrs: { 'stroke-width': 1.5, 'aria-hidden': 'true' } });
        };
        ['ql-title', 'ql-details', 'ql-vat', 'ql-valid'].forEach(id => ['input', 'change'].forEach(type => $(id).addEventListener(type, renderQuoteChecklist)));
        addEventListener('load', renderQuoteChecklist);
        $('quote-link-form').addEventListener('submit', async event => {
          event.preventDefault();
          const submit = event.target.querySelector('button[type=submit]');
          const price = Number($('ql-price').value);
          if ($('ql-title').value.trim().length < 3) { $('ql-status').textContent = QUOTE_ERRORS['bad-title']; return; }
          if (!(price >= 1 && price <= 100000)) { $('ql-status').textContent = QUOTE_ERRORS['bad-price']; return; }
          submit.disabled = true;
          $('ql-status').textContent = 'Creating…';
          try {
            const res = await fetch('/api/trade/quotes', {
              method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title: $('ql-title').value, details: $('ql-details').value, price, includesVat: $('ql-vat').checked, validDays: Number($('ql-valid').value) }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(QUOTE_ERRORS[body.error] || 'That didn’t work. Please try again.');
            renderQuoteLinks(body.quotes);
            event.target.reset();
            $('ql-vat').checked = true;
            $('ql-valid').value = '30';
            const url = `${location.origin}/q/${body.id}`;
            await navigator.clipboard?.writeText(url).catch(() => {});
            $('ql-status').textContent = 'Created. The link is copied: send it to your customer by text, WhatsApp or email.';
            const message = `Here’s your quote. You can see my checks and accept it here: ${url}`;
            $('ql-share-wa').href = `https://wa.me/?text=${encodeURIComponent(message)}`;
            $('ql-share-email').href = `mailto:?subject=${encodeURIComponent('Your quote')}&body=${encodeURIComponent(message)}`;
            $('ql-share').hidden = false;
          } catch (error) { $('ql-status').textContent = error.message; } finally { submit.disabled = false; }
        });
        // A quote written somewhere else ("New consumer unit + testing: £650 + VAT") becomes the form's fields: the last
        // £ amount is the price, the first line the job, the rest the details. It arrives from the Chrome extension
        // (?quote=), from sharing to the installed app (?text= / ?title=, manifest share_target), or by pasting.
        const parseQuoteText = raw => {
          const text = String(raw || '').replace(/\r/g, '').trim().slice(0, 2400);
          if (!text) return null;
          const amounts = [...text.matchAll(/£\s?(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?!\d)/g)];
          const last = amounts.at(-1);
          const price = last ? Number(last[1].replace(/,/g, '')) : NaN;
          const rest = last ? `${text.slice(0, last.index)} ${text.slice(last.index + last[0].length)}` : text;
          const vatExcluded = /(\+|plus|ex\.?|excl\.?|excluding)\s*vat/i.test(text);
          const lines = rest.replace(/(\+|plus|ex\.?|excl\.?|excluding|inc\.?|incl\.?|including)\s*vat/gi, '').split('\n').map(line => line.replace(/^[\s:–—-]+|[\s:–—,+-]+$/g, '').replace(/[\s,:–—-]*\b(total|price|cost|quote|all in)\s*(is|of)?$/i, '').trim()).filter(Boolean);
          let title = lines[0] || '';
          let details = lines.slice(1).join('\n');
          if (title.length > 120) {
            const cut = title.slice(0, 120).lastIndexOf(' ');
            details = `${title.slice(cut > 40 ? cut + 1 : 120)}\n${details}`.trim();
            title = title.slice(0, cut > 40 ? cut : 120);
          }
          return { title, details: details.slice(0, 2000), price: price >= 1 && price <= 100000 ? price : null, vatExcluded };
        };
        const fillQuote = parsed => {
          if (!parsed || parsed.title.length < 3) return false;
          $('ql-title').value = parsed.title;
          if (parsed.details) $('ql-details').value = parsed.details;
          if (parsed.price !== null) $('ql-price').value = String(parsed.price);
          if (parsed.vatExcluded) $('ql-vat').checked = false;
          renderQuoteChecklist();
          $('ql-status').textContent = parsed.price === null ? 'Filled in from your text. Add the price, check it, then create the link.' : 'Filled in from your text. Check it, then create the link.';
          return true;
        };
        $('ql-title').addEventListener('paste', event => {
          const pasted = event.clipboardData?.getData('text') || '';
          if (!/£\s?\d/.test(pasted) && !pasted.includes('\n')) return;
          event.preventDefault();
          fillQuote(parseQuoteText(pasted));
        });
        {
          const params = new URLSearchParams(location.search);
          const shared = params.get('quote') || [params.get('title'), params.get('text')].filter(Boolean).join('\n');
          if (shared && fillQuote(parseQuoteText(shared))) {
            ['quote', 'title', 'text', 'url'].forEach(key => params.delete(key));
            history.replaceState(null, '', `${location.pathname}${params.toString() ? `?${params}` : ''}#quote-links`);
            setTimeout(() => { $('quote-links').scrollIntoView({ block: 'start' }); $('ql-price').focus({ preventScroll: true }); }, 600);
          }
        }
        $('quote-links-list').addEventListener('submit', async event => {
          const form = event.target.closest('[data-visit-form]');
          if (!form) return;
          event.preventDefault();
          const status = form.querySelector('[data-visit-status]');
          const button = form.querySelector('button[type=submit]');
          const data = new FormData(form);
          const area = String(data.get('visitArea') || '').trim().toUpperCase();
          if (!data.get('visitOn')) { status.textContent = QUOTE_ERRORS['bad-visit-date']; return; }
          if (!/^[A-Z]{1,2}\d[A-Z\d]?$/.test(area)) { status.textContent = QUOTE_ERRORS['bad-area']; return; }
          button.disabled = true;
          status.textContent = 'Saving…';
          try {
            const res = await fetch(`/api/trade/quotes/${encodeURIComponent(form.dataset.visitForm)}`, {
              method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'visit', visitOn: data.get('visitOn'), visitArea: area, discount: Number(data.get('discount')) }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(QUOTE_ERRORS[body.error] || 'That didn’t work. Please try again.');
            renderQuoteLinks(body.quotes);
          } catch (error) { status.textContent = error.message; button.disabled = false; }
        });
        $('quote-links-list').addEventListener('submit', async event => {
          const form = event.target.closest('[data-invoice-form]');
          if (!form) return;
          event.preventDefault();
          const status = form.querySelector('[data-invoice-status]');
          const button = form.querySelector('button[type=submit]');
          const data = Object.fromEntries(new FormData(form));
          if (String(data.businessAddress || '').trim().length < 5) { status.textContent = INVOICE_ERRORS['bad-business-address']; return; }
          const amount = Number(data.amount);
          if (!(amount >= 1 && amount <= 100000)) { status.textContent = INVOICE_ERRORS['bad-amount']; return; }
          button.disabled = true;
          status.textContent = 'Sending…';
          try {
            const res = await fetch('/api/trade/invoices', {
              method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ quoteId: form.dataset.invoiceForm, ...data, amount, dueDays: Number(data.dueDays) }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(INVOICE_ERRORS[body.error] || 'That didn’t work. Please try again.');
            lastInvoiceDetails = { businessAddress: data.businessAddress, vatNumber: data.vatNumber, paymentDetails: data.paymentDetails };
            renderQuoteLinks(body.quotes);
          } catch (error) { status.textContent = error.message; button.disabled = false; }
        });
        $('quote-links-list').addEventListener('click', async event => {
          const action = event.target.closest('[data-invoice-action]');
          if (!action) return;
          const paid = action.dataset.invoiceAction === 'paid';
          if (!paid && !confirm('Cancel this invoice? The customer’s link will show it as cancelled, and you can send a new one.')) return;
          const row = action.closest('div.flex.flex-col');
          const status = row?.querySelector('[data-invoice-status]');
          const method = row?.querySelector('[data-invoice-method]')?.value;
          action.disabled = true;
          if (status) status.textContent = paid ? 'Sending the receipt…' : 'Cancelling…';
          try {
            const res = await fetch(`/api/trade/invoices/${encodeURIComponent(action.dataset.invoiceId)}`, {
              method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: action.dataset.invoiceAction, method }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error('That didn’t work. Please try again.');
            renderQuoteLinks(body.quotes);
          } catch (error) { if (status) status.textContent = error.message; action.disabled = false; }
        });
        $('quote-links-list').addEventListener('click', async event => {
          const copy = event.target.closest('[data-quote-copy]');
          if (copy) {
            await navigator.clipboard?.writeText(copy.dataset.quoteCopy).catch(() => {});
            copy.lastChild.textContent = 'Copied';
            setTimeout(() => { copy.lastChild.textContent = 'Copy'; }, 1500);
            return;
          }
          const action = event.target.closest('[data-quote-action]');
          if (!action) return;
          if (action.dataset.quoteAction === 'withdraw' && !confirm('Withdraw this quote? The customer will no longer be able to accept it.')) return;
          action.disabled = true;
          try {
            const res = await fetch(`/api/trade/quotes/${encodeURIComponent(action.dataset.quoteId)}`, {
              method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: action.dataset.quoteAction }),
            });
            const body = await res.json().catch(() => ({}));
            if (res.ok) renderQuoteLinks(body.quotes); else action.disabled = false;
          } catch { action.disabled = false; }
        });

        let customers = [];
        async function loadCustomers() {
          try {
            const res = await fetch('/api/trade/customers', { credentials: 'same-origin', cache: 'no-store' });
            customers = res.ok ? (await res.json()).customers : [];
          } catch { customers = []; }
          $('customers-empty').hidden = customers.length > 0;
          $('customers-csv').hidden = customers.length === 0;
          $('customers-list').innerHTML = customers.map(c => `<li class="card card-tight stack gap-1">
            <span class="min-w-0"><span class="block">${esc(c.name)}</span><span class="small block">${esc(c.lastJob)}${c.jobs > 1 ? ' · ' + c.jobs + ' jobs' : ''}</span></span>
            <span class="row">
              ${c.phone ? `<a href="tel:${esc(c.phone)}" class="btn btn-secondary btn-sm"><i data-lucide="phone" class="icon"></i>${esc(c.phone)}</a>` : ''}
              <a href="mailto:${esc(c.email)}" class="btn btn-secondary btn-sm"><i data-lucide="mail" class="icon"></i>${esc(c.email)}</a>
            </span>
          </li>`).join('');
          icons();
        }
        $('customers-csv').addEventListener('click', () => {
          // Cells starting with = + - @ are prefixed so spreadsheet apps never treat them as formulas.
          const cell = value => { let text = String(value ?? ''); if (/^[=+\-@\t\r]/.test(text)) text = "'" + text; return '"' + text.replace(/"/g, '""') + '"'; };
          const rows = [['Name', 'Email', 'Phone', 'Last job', 'Last job date', 'Jobs together'], ...customers.map(c => [c.name, c.email, c.phone, c.lastJob, c.lastJobOn, c.jobs])];
          const blob = new Blob([rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = 'hobwell-customers.csv';
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        });

        $('trade-delete-form').addEventListener('submit', async event => {
          event.preventDefault();
          const password = $('trade-delete-password').value;
          if (!password) { $('trade-delete-error').textContent = 'Enter your password to confirm.'; $('trade-delete-password').focus(); return; }
          const button = event.currentTarget.querySelector('button');
          button.disabled = true;
          $('trade-delete-error').textContent = '';
          try {
            const response = await fetch('/api/auth/delete-user', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
            if (response.ok) { try { sessionStorage.removeItem('hobwell:kind'); } catch {} location.replace('/?account=deleted'); return; }
            $('trade-delete-error').textContent = response.status === 429 ? 'Too many attempts. Please wait a minute.' : 'That password didn’t match. Your account hasn’t been deleted.';
          } catch {
            $('trade-delete-error').textContent = 'Something went wrong. Your account hasn’t been deleted.';
          }
          button.disabled = false;
        });

        $('setup-form').addEventListener('submit', async event => {
          event.preventDefault();
          const businessName = $('setup-business').value.trim();
          const tradeType = $('setup-trade').value;
          if (businessName.length < 2) { $('setup-error').textContent = 'Please add your business name.'; $('setup-business').focus(); return; }
          if (!tradeType) { $('setup-error').textContent = 'Please choose your trade.'; $('setup-trade').focus(); return; }
          $('setup-error').textContent = '';
          const button = event.currentTarget.querySelector('button[type="submit"]');
          button.disabled = true;
          try {
            const conversionId = 'reg-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
            const res = await fetch('/api/trade/account', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ businessName, tradeType, conversionId, source: window.hobwellSource?.() ?? null }) });
            if (!res.ok) throw new Error('setup failed');
            window.hobwellConversion?.('CompleteRegistration', { content_name: 'Trade account' }, { id: conversionId });
            show(await res.json(), window.__hobwellUser || {});
          } catch {
            $('setup-error').textContent = 'That didn’t work. Please try again.';
            button.disabled = false;
          }
        });

        (async () => {
          const session = await (window.hobwellSession || fetch('/api/auth/get-session', { credentials: 'same-origin', cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => (d && d.user ? d : null)).catch(() => null));
          if (!session) { location.replace('/sign-in?next=' + encodeURIComponent('/trade' + (/^#[\w-]+$/.test(location.hash) ? location.hash : ''))); return; }
          window.__hobwellUser = session.user;
          try {
            const res = await fetch('/api/trade/account', { credentials: 'same-origin', cache: 'no-store' });
            const account = await res.json();
            if (account.trade) { show(account, session.user); return; }
          } catch {}
          $('trade-loading').hidden = true;
          $('trade-setup').hidden = false;
          icons();
        })();
      })();
