// The brief page's behaviour (/brief, lib/pages/brief-page.ts). Moved unchanged from the old page
// (public/hobwell/brief.html, kept for rollback) on 31 Dec 2026: only the styling hooks changed (step badge, dropdown
// options, job chips, the "anything stopping you?" card) and guards for the old page's own header and footer.

// ---- Write it from a photo (the editor) ----
        // "Write it from a photo": drafts the two boxes from one photo (app/api/brief-photo). Fills empty boxes only,
        // so it never overwrites what someone has written.
        (() => {
          const input = document.getElementById('photo-draft'), status = document.getElementById('photo-draft-status');
          const fill = (id, text) => {
            const box = document.getElementById(id);
            if (!box || !text) return false;
            if (!box.value.trim()) box.value = text;
            else if (!box.value.includes(text)) box.value = box.value.trim() + '\n\nFrom the photo: ' + text;
            box.dispatchEvent(new Event('input', { bubbles: true }));
            return true;
          };
          input.addEventListener('change', async () => {
            const file = input.files && input.files[0];
            input.value = '';
            if (!file) return;
            if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { status.textContent = 'Choose a JPEG, PNG or WebP photo. On an iPhone, share it as “Most compatible” or take a screenshot.'; return; }
            if (file.size > 8 * 1024 * 1024) { status.textContent = 'That photo is over 8 MB. Choose a smaller one.'; return; }
            status.textContent = 'Looking at your photo…';
            const body = new FormData(); body.append('photo', file);
            try {
              const res = await fetch('/api/brief-photo', { method: 'POST', body });
              const data = await res.json().catch(() => ({}));
              if (res.status === 429) { status.textContent = 'Too many photos are being read right now. Describe the job in your own words, or try again later.'; return; }
              if (data.result === 'not-a-job') { status.textContent = 'I couldn’t see a job to describe in that photo. Try a closer photo of the problem, or describe it in your own words.'; return; }
              if (data.result !== 'ok') { status.textContent = 'That didn’t work. Describe the job in your own words instead.'; return; }
              fill('field-job', data.job); fill('field-scope', data.details);
              status.textContent = 'Written from your photo. Check it and change anything that’s wrong: you know the job best. The photo isn’t kept. To show it to professionals, add it under Photos.';
              document.getElementById('field-job').focus();
            } catch { status.textContent = 'That didn’t work. Describe the job in your own words instead.'; }
          });
        })();

// ---- The brief ----
      const $ = id => document.getElementById(id);
      // WhatsApp updates (lib/whatsapp.ts): only offered once they're switched on.
      fetch('/api/whatsapp').then(r => (r.ok ? r.json() : null)).then(s => { if (s?.ready) $('whatsapp-optin-row').hidden = false; }).catch(() => {});
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      // /brief?job=…&postcode=… (from AI assistants via the request_quotes tool, lib/mcp.ts): the same hand-off as the
      // homepage form, so the homeowner lands on a brief already written and still checks and sends it themselves.
      try {
        const params = new URLSearchParams(location.search);
        const job = (params.get('job') || '').trim().slice(0, 500);
        const postcode = (params.get('postcode') || '').trim().toUpperCase().slice(0, 8);
        if (job.length >= 3) {
          sessionStorage.setItem('hobwell-homepage-job-v1', JSON.stringify({ job, postcode: /^[A-Z]{1,2}\d[A-Z\d]?(\s*\d[A-Z]{2})?$/.test(postcode) ? postcode : '', trade: 'Not specified', range: null, area: 'regional UK', createdAt: Date.now() }));
          sessionStorage.removeItem('hobwell-brief-draft-v1');
          sessionStorage.removeItem('hobwell-review-brief-v1');
          params.delete('job');
          params.delete('postcode');
          history.replaceState(null, '', location.pathname + (params.toString() ? `?${params}` : '') + location.hash);
        }
      } catch {}
      const key = 'hobwell-review-brief-v1';
      const fields = ['title', 'location', 'job', 'scope', 'access', 'agreement'];
      const services = ['Plumbing', 'Electrical', 'Handyman', 'Air conditioning / HVAC', 'Gardening & fencing', 'Heating', 'Roofing & driveways', 'Building & extensions', 'Tree removal', 'Roof & driveway cleaning', 'Move-in / move-out clearance', 'Mechanic', 'Accounting & tax', 'Tutoring / 11+ / GCSE / A-level', 'Web development / AI / software'];
      const timings = ['As soon as possible', 'Within a week, if possible', 'Within a month', 'I’m flexible', 'To be discussed'];
      let brief = {
        service: 'Plumbing',
        timing: 'Within a week, if possible',
        title: 'Repair a dripping kitchen tap',
        location: 'HP13 · High Wycombe',
        job: 'Our kitchen mixer tap drips continuously, even when both handles are turned off. We’d like someone to check it and repair it, or advise on a replacement if needed.',
        scope: 'One mixer tap in the kitchen. No replacement parts or tap bought yet. Please include any parts needed in the quote and let us know before replacing the fitting.',
        access: 'Ground-floor kitchen with access to the cupboard beneath the sink. Weekday mornings usually work best.',
        agreement: 'Final scope, parts, total price including VAT, and a suitable visit time. Please confirm any call-out or minimum charge before the visit.',
        range: [95, 140],
        checks: [false, false, false]
      };
      // The example brief shows what a good brief looks like; it must never be sent as a real job (chapter 35, CJ-093).
      const EXAMPLE_JOB = brief.job;
      const EXAMPLE = JSON.parse(JSON.stringify(brief));
      // A first visit with nothing to go on starts at step 1 with an empty brief; the example is one tap away,
      // clearly marked (chapter 36, GJ-006, GJ-007; chapter 35, CJ-032, CJ-036).
      const hadDraft = (() => { try { return !!sessionStorage.getItem(key); } catch { return false; } })();
      let stored = true;
      let opener;
      let toastTimer;
      let copyTimer;
      const animations = new Set();

      function animate(element, frames, options = {}) {
        if (!element || motion.matches || !element.animate) return null;
        const animation = element.animate(frames, { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)', ...options });
        animations.add(animation);
        animation.onfinish = animation.oncancel = () => animations.delete(animation);
        return animation;
      }
      motion.addEventListener('change', () => {
        if (motion.matches) animations.forEach(animation => animation.finish());
      });
      function icons() {
        if (window.lucide) lucide.createIcons({ attrs: { 'stroke-width': 1.5, 'aria-hidden': 'true' } });
      }
      function notify(message) {
        clearTimeout(toastTimer);
        $('toast-text').textContent = message;
        $('toast').classList.remove('hidden');
        $('toast').classList.add('flex');
        animate($('toast'), [{ opacity: 0, transform: 'translateY(12px) scale(.98)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }]);
        toastTimer = setTimeout(() => {
          $('toast').classList.add('hidden');
          $('toast').classList.remove('flex');
        }, 5000);
      }
      function save() {
        try { sessionStorage.setItem(key, JSON.stringify(brief)); } catch { stored = false; }
        $('save-indicator').textContent = stored ? 'Private draft, saved in this tab' : 'Private draft, on this page only';
        $('storage-note').textContent = stored ? 'Saved in this tab only. Download a copy to keep it.' : 'Your draft stays on this page while it’s open. Copy or download it before you leave.';
      }
      try {
        const saved = JSON.parse(sessionStorage.getItem(key) || 'null');
        if (saved && typeof saved === 'object') {
          Object.keys(brief).forEach(field => {
            if (typeof saved[field] === 'string') brief[field] = saved[field];
          });
          if (Array.isArray(saved.checks)) brief.checks = [0, 1, 2].map(i => saved.checks[i] === true);
          brief.range = Array.isArray(saved.range) && saved.range.length === 2 ? saved.range.map(Number) : null;
        } else {
          const previous = JSON.parse(sessionStorage.getItem('hobwell-job-draft-v2') || 'null');
          const incoming = JSON.parse(sessionStorage.getItem('hobwell-homepage-job-v1') || 'null');
          if (incoming && typeof incoming.job === 'string' && incoming.job.trim() && (!previous || (incoming.createdAt || 0) >= (previous.updatedAt || previous.createdAt || 0))) {
            const job = incoming.job.trim();
            const postcode = String(incoming.postcode || '').trim().toUpperCase();
            const range = Array.isArray(incoming.range) && incoming.range.length === 2 ? incoming.range.map(Number) : null;
            const place = /^HP1[0-5]$/.test(postcode.split(/\s+/)[0]) ? 'High Wycombe' : (incoming.area && !/regional|baseline/.test(incoming.area) ? incoming.area : '');
            const firstSentence = job.split(/(?<=[.!?])\s|\n/)[0].replace(/[.!?]+$/, '');
            const title = firstSentence.length > 80 ? firstSentence.slice(0, 78).trimEnd() + '…' : firstSentence;
            const trade = typeof incoming.trade === 'string' && incoming.trade !== 'Not specified' ? incoming.trade : '';
            brief.service = services.find(name => name.toLowerCase().startsWith(trade.toLowerCase().split(/[\s/&]/)[0])) || trade || 'Other';
            brief.title = title.charAt(0).toUpperCase() + title.slice(1);
            brief.job = job;
            brief.location = place ? `${postcode} · ${place}` : postcode;
            brief.timing = 'To be discussed';
            brief.scope = '';
            brief.access = '';
            brief.range = range;
            brief.agreement = `Final scope, parts, total price including VAT, and a suitable visit time.${range ? ` Typical UK guide for this kind of job: £${range[0]} – £${range[1]}.` : ''} Please confirm any call-out or minimum charge before the visit.`;
          } else if (previous && typeof previous.job === 'string' && previous.job.trim()) {
            const names = { plumbing: services[0], electrical: services[1], handyman: services[2], hvac: services[3], gardening: services[4], heating: services[5], roofing: services[6], trees: services[7], pressure: services[8], clearance: services[9], mechanic: services[10], accounting: services[11], tutoring: services[12], software: services[13] };
            brief.service = names[previous.trade] || 'Other';
            brief.range = null;
            brief.title = brief.service + ' — job enquiry';
            brief.job = previous.job;
            brief.location = typeof previous.location === 'string' ? previous.location : '';
            brief.access = typeof previous.extra === 'string' ? previous.extra : '';
            brief.scope = '';
            brief.timing = 'To be discussed';
          }
        }
      } catch { stored = false; }

      // Common jobs (standard-briefs.js): a ready-written brief, with the typical UK price from the same list the
      // quote checker uses. /brief?start=<slug> opens with one filled in.
      const STARTERS = (window.HOBWELL_STANDARD_BRIEFS || []).map(s => {
        const priced = (window.HOBWELL_QUOTE_JOBS || []).find(j => j[0] === s.job);
        return { ...s, range: priced ? [priced[1], priced[2]] : Array.isArray(s.range) ? s.range : null };
      }).filter(s => services.includes(s.service) && s.range);
      const POPULAR = ['boiler-service', 'eicr', 'dripping-tap', 'gas-safety-check', 'consumer-unit', 'gutters-cleared', 'lock-repair'];
      let starterApplied = false;
      // Whether there's writing of the visitor's own to protect: anything other than the example brief, until a
      // common job replaces it, and any edit made since.
      let userEdited = brief.title !== 'Repair a dripping kitchen tap';
      function applyStarter(s) {
        Object.assign(brief, {
          service: s.service,
          title: s.title,
          job: s.description,
          scope: s.scope,
          access: '',
          location: '',
          timing: 'Within a month',
          range: s.range.slice(),
          checks: [false, false, false],
          agreement: `Final scope, parts, total price including VAT, and a suitable visit time. Typical UK guide for this kind of job: £${s.range[0]} – £${s.range[1]}. Please confirm any call-out or minimum charge before the visit.`
        });
        starterApplied = true;
        userEdited = false;
        // The same once-per-visit "Brief started" as a first edit, marked as coming from a common job.
        let first = true;
        try {
          first = !sessionStorage.getItem('hw-brief-started');
          sessionStorage.setItem('hw-brief-started', '1');
        } catch {}
        if (first) window.va?.('event', { name: 'Brief started', data: { service: s.service, from: 'common-job' } });
        window.va?.('event', { name: 'Common job chosen', data: { job: s.slug } });
      }
      try {
        const wanted = new URLSearchParams(location.search).get('start');
        const starter = wanted && STARTERS.find(s => s.slug === wanted);
        if (starter) {
          applyStarter(starter);
          const url = new URL(location.href);
          url.searchParams.delete('start');
          history.replaceState(null, '', url.pathname + url.search + url.hash);
        }
      } catch {}

      // Match fees by estimated job total. Keep in step with the fee table on the business page.
      const MATCH_FEES = [
        { upTo: 300, fee: 9 },
        { upTo: 1500, fee: 25 },
        { upTo: 5000, fee: 49 },
        { upTo: Infinity, fee: 95 },
      ];
      const matchFeeFor = value => (MATCH_FEES.find(band => value < band.upTo) || MATCH_FEES[MATCH_FEES.length - 1]).fee;
      function renderFee() {
        const range = Array.isArray(brief.range) && brief.range.every(n => Number.isFinite(n) && n > 0) ? brief.range : null;
        // Only what Hobwell controls (runs/2027-01-01-brief-review.md, P-044): it never charges the homeowner and takes
        // no share of the job. It can't promise a trade won't build the fee into a quote, so the page doesn't.
        let sentence = 'The professional you choose pays Hobwell one fixed fee, from £9 for a small job to £95 for a major one.';
        if (range) {
          const [low, high] = range.map(matchFeeFor);
          const amount = low === high ? `£${low}` : `£${low} to £${high}`;
          sentence = `For a job like this (£${range[0]} to £${range[1]} in our price guide), the professional you choose pays Hobwell a fixed ${amount} fee.`;
        }
        $('fee-estimate').textContent = `${sentence} Hobwell never charges you, and takes no share of the job.`;
      }

      function render() {
        document.querySelectorAll('[data-view]').forEach(element => {
          element.textContent = brief[element.dataset.view] || 'To be discussed';
        });
        const empty = !brief.title && !brief.job;
        $('brief-start').hidden = !empty;
        $('brief-view').hidden = empty;
        $('example-note').hidden = brief.job !== EXAMPLE_JOB;
        $('brief-author').textContent = brief.job === EXAMPLE_JOB ? 'example' : 'written by you';
        if ($('submitted').hidden) {
          // How it works shows from the first visit (GJ-002, GJ-003: purpose and expectations at the start).
          $('next-steps').hidden = false;
          $('draft-line').hidden = empty;
          $('brief-title').textContent = empty ? 'Describe your job' : 'Check your brief, then send it';
          $('brief-lead').textContent = empty
            ? 'Up to 3 local professionals whose ID and insurance Hobwell has checked will quote. Free, and nothing is booked until you choose.'
            : 'Check it reads right, then send it. Up to 3 local professionals whose ID and insurance Hobwell has checked will quote. Free, and nothing is booked until you choose.';
          $('step-describe').toggleAttribute('aria-current', empty);
          if (empty) $('step-describe').setAttribute('aria-current', 'step');
          $('step-review').toggleAttribute('aria-current', !empty);
          if (!empty) $('step-review').setAttribute('aria-current', 'step');
        }
        // Postcode missing? Ask for it here, in the Send step, not in the whole job editor (F-008, CJ-071).
        $('send-postcode-field').hidden = hasOutward(brief.location);
        renderFee();
      }

      function showSubmitted(submitted) {
        $('brief-view').classList.toggle('hidden', submitted);
        $('next-steps').hidden = submitted;
        $('submitted').hidden = !submitted;
        $('step-review').toggleAttribute('aria-current', !submitted);
        if (!submitted) $('step-review').setAttribute('aria-current', 'step');
        $('step-submit').toggleAttribute('aria-current', submitted);
        if (submitted) $('step-submit').setAttribute('aria-current', 'step');
        $('step-submit').classList.toggle('is-done', submitted);
        // The intro and the job picker belong to writing the brief, not to the sent screen (new page, 31 Dec 2026).
        document.querySelectorAll('[data-hide-when-sent]').forEach(el => { el.hidden = submitted; });
        $('brief-title').textContent = submitted ? 'Your brief is with Hobwell' : 'Check your brief, then send it';
        const target = submitted ? $('submitted') : $('submit-button');
        target.focus({ preventScroll: true });
        target.scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block: 'center' });
      }
      let signedIn = (window.hobwellSession || fetch('/api/auth/get-session', { credentials: 'same-origin', cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => (d && d.user ? d : null)).catch(() => null));
      const pageOpenedAt = performance.now();
      signedIn.then(current => {
        if (current) return;
        // New visitors make their free account right here and the job goes in the same step, rather than
        // being sent off to a separate sign-in page first.
        $('account-fields').hidden = false;
        $('submit-label').textContent = 'Create account and send';
        $('submit-status').textContent = 'Free. You’ll see quotes before anything is booked.';
      });
      $('account-password-toggle').addEventListener('click', event => {
        const field = $('account-password');
        const show = field.type === 'password';
        field.type = show ? 'text' : 'password';
        event.currentTarget.textContent = show ? 'Hide password' : 'Show password';
        event.currentTarget.setAttribute('aria-pressed', String(show));
      });
      const ACCOUNT_ERRORS = { PASSWORD_COMPROMISED: 'That password has appeared in a data breach elsewhere, so it isn’t safe. Choose a different one.' };
      /** Makes the account from the fields on this page. True once signed in; otherwise it says what to fix. */
      async function createAccountHere() {
        const name = $('account-name').value.trim();
        const email = $('account-email').value.trim();
        const password = $('account-password').value;
        const fail = (message, field) => { $('submit-status').textContent = message; field?.focus(); return false; };
        if (!name) return fail('Enter your name.', $('account-name'));
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter an email address, like name@example.com.', $('account-email'));
        if (password.length < 8) return fail('Make your password at least 8 characters.', $('account-password'));
        $('submit-label').textContent = 'Creating your account…';
        const res = await fetch('/api/auth/sign-up/email', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, callbackURL: '/account?verified=1', website: $('account-website').value, formTime: Math.round(performance.now() - pageOpenedAt) }),
        }).catch(() => null);
        if (!res) return fail('Something went wrong. Check your connection and try again.');
        if (!res.ok) {
          const problem = await res.json().catch(() => null);
          if (problem && ACCOUNT_ERRORS[problem.code]) return fail(ACCOUNT_ERRORS[problem.code], $('account-password'));
          if (res.status === 403) return fail('We couldn’t confirm you’re a person. Refresh the page and try again.');
          if (res.status === 429) return fail('Too many tries. Wait a minute, then try again.');
          return fail('We couldn’t create an account with that email. If you already have one, use “I already have an account” above. Your job stays saved.', $('account-email'));
        }
        const conversionId = 'reg-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
        window.hobwellConversion?.('CompleteRegistration', { content_name: 'Homeowner account' }, { defer: true, id: conversionId });
        fetch('/api/conversions/registration', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conversionId }) }).catch(() => {});
        signedIn = Promise.resolve({ user: { name, email } });
        $('account-fields').hidden = true;
        return true;
      }
      const SUBMIT_ERRORS = {
        'bad-phone': ['Enter a UK phone number, like 07700 900123.', 'contact-phone'],
        'example-brief': ['This is still the example job. Use Edit the job to describe yours.', null],
        'bad-location': ['Add your postcode with Edit the job, so we can find people nearby.', null],
        'bad-title': ['Add a short title with Edit the job.', null],
        'bad-job': ['Say a bit more about the job with Edit the job.', null],
        'bad-service': ['Choose the type of work with Edit the job.', null],
        'rate-limited': ['You’ve sent several briefs today. Try again tomorrow, or contact us.', null],
      };
      // Photos and videos: checked here for a quick answer, and again on the server, which has the final say.
      const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'video/mp4', 'video/quicktime', 'video/webm'];
      const MEDIA_MAX = 6;
      const MEDIA_BYTES = 50 * 1024 * 1024;
      const chosenMedia = () => [...($('media-files').files || [])];
      $('media-files').addEventListener('change', () => {
        const files = chosenMedia();
        const bad = files.filter(f => !MEDIA_TYPES.includes(f.type) || f.size > MEDIA_BYTES);
        $('media-status').textContent = files.length > MEDIA_MAX
          ? `Choose up to ${MEDIA_MAX} files.`
          : bad.length
            ? `${bad.map(f => f.name).join(', ')}: use a photo or MP4/MOV/WebM video under 50 MB.`
            : files.length ? `${files.length} file${files.length === 1 ? '' : 's'} ready to add.` : '';
      });
      let uploader = null;
      const loadUploader = () => (uploader ??= new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = '/hobwell/vendor/blob-upload.js?v=12993fba';
        s.onload = () => resolve(window.hobwellUpload);
        s.onerror = reject;
        document.head.appendChild(s);
      }));
      const safeName = name => (name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^[._]+/, '').slice(0, 80) || 'file');
      // Returns a short note for the confirmation message, or '' when nothing was chosen.
      async function uploadMedia(ref) {
        const files = chosenMedia().filter(f => MEDIA_TYPES.includes(f.type) && f.size <= MEDIA_BYTES).slice(0, MEDIA_MAX);
        if (!files.length) return '';
        let done = 0;
        try {
          const put = await loadUploader();
          for (const [i, file] of files.entries()) {
            $('submit-label').textContent = `Adding ${i + 1} of ${files.length}…`;
            try {
              const blob = await put(`briefs/${ref}/${safeName(file.name)}`, file, pct => { $('submit-label').textContent = `Adding ${i + 1} of ${files.length}… ${Math.round(pct)}%`; });
              const res = await fetch('/api/briefs/media', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pathname: blob.pathname }) });
              if (res.ok) done++;
            } catch {}
          }
        } catch {}
        $('media-files').value = '';
        $('media-status').textContent = '';
        return done === files.length ? `${done} photo${done === 1 ? '' : 's'} or video${done === 1 ? '' : 's'} added.` : `${done} of ${files.length} files were added; the rest didn’t upload.`;
      }

      $('submit-button').addEventListener('click', async () => {
        if (brief.job === EXAMPLE_JOB) {
          $('submit-status').textContent = 'This is still the example job. Use Edit the job to describe yours, or start from a common job above.';
          document.querySelector('[data-edit]')?.focus();
          return;
        }
        // Asked before an account is made, not after, in the Send step itself (F-008, CJ-071). The Send-step answer
        // becomes the brief's place; the same test the server uses (outwardCode in lib/credentials.ts).
        if (!hasOutward(brief.location)) {
          const typed = $('send-postcode').value.trim().toUpperCase();
          const field = $('send-postcode-field');
          if (!hasOutward(typed)) {
            $('submit-status').textContent = 'Add your postcode district, like HP13, so we can find professionals nearby.';
            field.classList.add('has-error');
            $('send-postcode').setAttribute('aria-invalid', 'true');
            $('send-postcode').addEventListener('input', () => { field.classList.remove('has-error'); $('send-postcode').removeAttribute('aria-invalid'); }, { once: true });
            $('send-postcode').focus();
            return;
          }
          brief.location = typed;
          $('field-location').value = typed;
          render();
          save();
        }
        const phone = $('contact-phone').value.trim();
        if (!/^(?:\+44|0)\d{9,10}$/.test(phone.replace(/[\s()-]/g, ''))) {
          $('submit-status').textContent = SUBMIT_ERRORS['bad-phone'][0];
          $('contact-phone').focus();
          return;
        }
        $('submit-button').disabled = true;
        if (!(await signedIn)) {
          const made = await createAccountHere();
          if (!made) {
            $('submit-button').disabled = false;
            $('submit-label').textContent = 'Create account and send';
            return;
          }
        }
        $('submit-label').textContent = 'Sending…';
        const leadId = 'lead-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
        try {
          const res = await fetch('/api/briefs', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'create', remedial: $('remedial').checked, service: brief.service, title: brief.title, job: brief.job, scope: brief.scope, access: brief.access, timing: brief.timing, location: brief.location, address: $('contact-address').value, phone, range: brief.range, referredBy: referral?.id, requestedTrade: requestedTrade?.id, conversionId: leadId, whatsapp: !$('whatsapp-optin-row').hidden && $('whatsapp-optin').checked, source: window.hobwellSource?.() ?? null }),
          });
          const data = await res.json().catch(() => ({}));
          const askedFor = requestedTrade?.name || 'The business you asked for';
          if (res.ok) { referral = null; requestedTrade = null; try { sessionStorage.removeItem(REFERRAL_KEY); sessionStorage.removeItem(REQUEST_KEY); } catch {} }
          if (!res.ok) {
            const [message, field] = SUBMIT_ERRORS[data.error] || ['That didn’t send. Try again.', null];
            $('submit-status').textContent = message;
            if (field) $(field).focus();
            return;
          }
          // The visitor survey below never asks someone who has just sent their job.
          window.hobwellBriefSent = true;
          // "A job was sent", for Meta ads (with consent only): held until a page where the Pixel may run, and the
          // server sends its own copy with the same ID, so it's counted once.
          window.hobwellConversion?.('Lead', { content_name: brief.service || 'Job' }, { defer: true, id: leadId });
          document.getElementById('visitor-question')?.remove();
          const mediaNote = await uploadMedia(data.ref);
          $('submitted-ref').textContent = data.ref;
          $('submitted-sent').textContent = data.direct === 'sent'
            ? `Done. It’s gone to ${askedFor}. If they can’t quote within two days, we’ll also ask up to two other checked professionals nearby and email you.`
            : `${data.direct === 'not-qualified' ? `${askedFor} can’t take this job through Hobwell just now (it may be outside their area or trade). ` : ''}${data.matched
              ? `Done. It’s gone to ${data.matched === 1 ? 'one checked professional' : data.matched + ' checked professionals'} nearby.`
              : 'Done. It’s saved with your reference.'}`;
          $('submitted-unmatched').hidden = data.matched > 0;
          // Nobody covers it yet: the customer can invite a business they already know. Only the trade and the
          // postcode district go in the link, never who they are or what they wrote.
          $('invite-box').hidden = data.matched > 0;
          if (!data.matched) {
            const area = (String(brief.location || '').toUpperCase().match(/^[A-Z]{1,2}\d[A-Z\d]?/) || [''])[0];
            const invite = `${location.origin}/business?invite=1&service=${encodeURIComponent(brief.service || '')}${area ? `&area=${encodeURIComponent(area)}` : ''}#join`;
            const message = `Hi, I’ve posted a ${String(brief.service || 'home').toLowerCase()} job on Hobwell${area ? ` (${area})` : ''} and I’d like you to quote. It’s free to join, with no lead fees: ${invite}`;
            $('invite-whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(message);
            $('invite-email').href = 'mailto:?subject=' + encodeURIComponent('Could you quote for my job?') + '&body=' + encodeURIComponent(message);
            $('invite-copy').onclick = async () => {
              await navigator.clipboard?.writeText(invite).catch(() => {});
              $('invite-copy').lastChild.textContent = 'Copied';
              setTimeout(() => { $('invite-copy').lastChild.textContent = 'Copy link'; }, 1500);
            };
            const job = String(brief.service || 'home').toLowerCase();
            const groupLink = `${location.origin}/business?invite=1&service=${encodeURIComponent(brief.service || '')}${area ? `&area=${encodeURIComponent(area)}` : ''}&utm_source=local-group&utm_medium=social#join`;
            const post = `Looking for quotes for a ${job} job${area ? ` in ${area}` : ''}.\nI’ve put it on Hobwell, so only trades with checked ID and insurance can quote. No DMs, thanks. If you’re a local trade, get checked (free, no lead fees) and it comes to you: ${groupLink}`;
            $('group-post').textContent = post;
            $('group-copy').onclick = async () => {
              await navigator.clipboard?.writeText(post).catch(() => {});
              $('group-copy').lastChild.textContent = 'Copied';
              window.va?.('event', { name: 'Group post copied', data: { service: String(brief.service || '').slice(0, 60) } });
              setTimeout(() => { $('group-copy').lastChild.textContent = 'Copy post'; }, 1500);
            };
            window.va?.('event', { name: 'Invite shown', data: { service: String(brief.service || '').slice(0, 60) } });
          }
          // High-level outside work usually means scaffolding: offer notes so neighbours can share it.
          const briefWords = Object.values(brief).filter(v => typeof v === 'string').join(' ');
          const scaffoldWork = (briefWords.match(/\b(roof|chimney|gutter|fascia|soffit|render|repoint|scaffold)/i) || [''])[0].toLowerCase();
          $('scaffold-box').hidden = !scaffoldWork;
          if (scaffoldWork) {
            const district = (String(brief.location || '').toUpperCase().match(/^[A-Z]{1,2}\d[A-Z\d]?/) || [''])[0];
            const work = { roof: 'roof', chimney: 'chimney', gutter: 'gutter', fascia: 'fascia and soffit', soffit: 'fascia and soffit', render: 'rendering', repoint: 'repointing', scaffold: 'outside' }[scaffoldWork] || 'roof';
            $('scaffold-notes').href = `/neighbour-notes?work=${encodeURIComponent(work)}${district ? `&area=${encodeURIComponent(district)}` : ''}`;
            const streetLink = `${location.origin}/brief?job=${encodeURIComponent(`I’d like to share scaffolding going up nearby${district ? ` in ${district}` : ''}. The work I need while it’s up: `)}${district ? `&postcode=${encodeURIComponent(district)}` : ''}&utm_source=neighbour-note&utm_medium=message`;
            const streetMessage = `Hi neighbours, I’m having ${work} work done soon and there’ll be scaffolding up. If your roof, chimney or gutters need anything, you could have it done while it’s up and share the cost. Message me, or post your job free (checked trades only): ${streetLink}`;
            $('scaffold-copy').onclick = async () => {
              await navigator.clipboard?.writeText(streetMessage).catch(() => {});
              $('scaffold-copy').lastChild.textContent = 'Copied';
              setTimeout(() => { $('scaffold-copy').lastChild.textContent = 'Copy a message for your street'; }, 1500);
            };
          }
          $('submitted-unmatched').textContent = 'No checked professional for this work covers your area yet. Your brief is saved, the Hobwell team knows, and we’ll email you when someone can quote.';
          $('submit-status').textContent = ['You’ll see quotes before anything is booked.', mediaNote].filter(Boolean).join(' ');
          // Say "sent" only when someone received it; otherwise it's saved until a checked professional covers the area.
          const reached = data.direct === 'sent' || data.matched > 0;
          $('submitted-badge').textContent = reached ? 'Brief sent' : 'Brief saved';
          $('submitted-state').textContent = reached ? 'Sent.' : 'Saved.';
          showSubmitted(true);
          // Start at the top of the confirmation, not wherever the send button was (chapter 35, CJ-046; GJ-037).
          $('submitted').scrollIntoView({ block: 'start' });
          $('submitted').focus({ preventScroll: true });
          // Vercel Web Analytics: a virtual page view counts briefs on every plan, and the custom event adds detail
          // on Pro. Only the trade, postcode district and whether anyone matched: never names, contact details or the job.
          const district = (String(brief.location || '').toUpperCase().match(/^[A-Z]{1,2}\d[A-Z\d]?/) || [''])[0];
          window.va?.('pageview', { route: '/brief/submitted', path: '/brief/submitted' });
          window.va?.('event', { name: 'Brief submitted', data: { service: String(brief.service || '').slice(0, 60), district: district || null, matched: data.matched > 0 } });
        } catch {
          $('submit-status').textContent = 'That didn’t send. Check your connection and try again.';
        } finally {
          $('submit-button').disabled = false;
          $('submit-label').textContent = 'Send to Hobwell';
        }
      });
      $('back-to-brief').addEventListener('click', () => showSubmitted(false));
      // The 3 quick checks are one "Before you send" line now, not tick-boxes that block Send (F-008, CJ-071).
      function hasOutward(value) {
        return /\b([A-Z]{1,2}\d[A-Z\d]?)(?:\s*\d[A-Z]{2})?\b/.test(String(value || '').toUpperCase());
      }


      const closers = [];
      function dropdown(buttonId, panelId, values, onSelect, getValue) {
        const button = $(buttonId), panel = $(panelId);
        let animation;
        function close(restore = false) {
          if (animation) animation.cancel();
          panel.classList.add('hidden');
          button.setAttribute('aria-expanded', 'false');
          button.querySelector('[data-lucide], svg')?.classList.remove('rotate-180');
          if (restore) button.focus();
        }
        function open() {
          closers.forEach(fn => fn());
          panel.classList.remove('hidden');
          button.setAttribute('aria-expanded', 'true');
          button.querySelector('[data-lucide], svg')?.classList.add('rotate-180');
          panel.querySelectorAll('[data-option]').forEach(option => {
            const selected = option.dataset.option === getValue?.();
            option.setAttribute('aria-pressed', String(selected));
            option.classList.toggle('is-selected', selected);
          });
          animation = animate(panel, [{ opacity: 0, transform: 'translateY(-7px) scale(.98)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: 240 });
          (panel.querySelector('[aria-pressed="true"]') || panel.querySelector('button'))?.focus({ preventScroll: true });
        }
        if (values) {
          values.forEach(value => {
            const option = document.createElement('button');
            option.type = 'button';
            option.dataset.option = value;
            option.textContent = value;
            option.className = 'option';
            panel.append(option);
            option.addEventListener('click', () => { onSelect(value); close(true); });
          });
        }
        button.addEventListener('click', () => button.getAttribute('aria-expanded') === 'true' ? close() : open());
        const wrapper = button.parentElement;
        wrapper.addEventListener('keydown', event => {
          const expanded = button.getAttribute('aria-expanded') === 'true';
          if (event.key === 'Escape' && expanded) {
            event.preventDefault(); event.stopPropagation(); close(true);
          }
          if (!expanded && ['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); open(); return; }
          if (!expanded) return;
          const options = [...panel.querySelectorAll('button')];
          const index = options.indexOf(document.activeElement);
          let next;
          if (event.key === 'ArrowDown') next = (index + 1) % options.length;
          if (event.key === 'ArrowUp') next = (index - 1 + options.length) % options.length;
          if (event.key === 'Home') next = 0;
          if (event.key === 'End') next = options.length - 1;
          if (next !== undefined) { event.preventDefault(); options[next]?.focus(); }
        });
        document.addEventListener('click', event => { if (!wrapper.contains(event.target)) close(); });
        wrapper.addEventListener('focusout', () => setTimeout(() => { if (!wrapper.contains(document.activeElement)) close(); }, 0));
        closers.push(close);
        return close;
      }

      let editService = brief.service, editTiming = brief.timing;
      dropdown('service-button', 'service-options', services, value => { editService = value; $('service-value').textContent = value; $('service-button').closest('.field').classList.remove('has-error'); }, () => editService);
      dropdown('timing-button', 'timing-options', timings, value => { editTiming = value; $('timing-value').textContent = value; }, () => editTiming);
      const closeExport = dropdown('export-button', 'export-options');

      function openEditor(button) {
        opener = button;
        editService = brief.service;
        editTiming = brief.timing;
        $('service-value').textContent = editService || 'Choose the type of work';
        $('timing-value').textContent = editTiming;
        $('service-button').closest('.field').classList.remove('has-error');
        fields.forEach(field => $('field-' + field).value = brief[field]);
        $('field-job').setCustomValidity('');
        $('field-title').setCustomValidity('');
        $('editor').showModal();
        document.body.classList.add('overflow-hidden');
        animate($('editor'), [{ opacity: 0, transform: 'translateY(18px) scale(.98)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }]);
      }
      document.querySelectorAll('[data-edit]').forEach(button => button.addEventListener('click', () => openEditor(button)));
      document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => $('editor').close()));
      $('editor').addEventListener('close', () => {
        closers.forEach(close => close());
        document.body.classList.remove('overflow-hidden');
        opener?.focus();
      });
      $('edit-form').addEventListener('input', event => event.target.setCustomValidity?.(''));
      // Vercel Web Analytics: "Brief started" once per visit, on the first edit. Only the trade, never the text.
      $('edit-form').addEventListener('input', () => {
        try {
          if (sessionStorage.getItem('hw-brief-started')) return;
          sessionStorage.setItem('hw-brief-started', '1');
        } catch {}
        window.va?.('event', { name: 'Brief started', data: { service: String(brief.service || '').slice(0, 60) } });
      }, { once: true });
      $('edit-form').addEventListener('submit', event => {
        event.preventDefault();
        if (!editService) {
          $('service-button').closest('.field').classList.add('has-error');
          $('service-button').focus();
          return;
        }
        if (!$('field-title').value.trim()) {
          $('field-title').setCustomValidity('Add a short title for the job.');
          $('field-title').reportValidity();
          return;
        }
        if ($('field-job').value.trim().length < 10) {
          $('field-job').setCustomValidity('Say a bit more about the job: at least 10 characters.');
          $('field-job').reportValidity();
          return;
        }
        fields.forEach(field => brief[field] = $('field-' + field).value.trim());
        if (brief.service !== editService) brief.range = null;
        brief.service = editService;
        brief.timing = editTiming;
        brief.checks = [false, false, false];
        render();
        save();
        $('editor').close();
        animate($('brief-paper'), [{ opacity: .45, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 500 });
        notify('Saved. Give it a quick check before you send.');
        document.dispatchEvent(new Event('hobwell:brief-saved'));
      });

      function preparedText() {
        return [
          'HOBWELL / JOB BRIEF',
          brief.title,
          `Service: ${brief.service}`,
          `Location: ${brief.location || 'To be discussed'}`,
          `Preferred timing: ${brief.timing}`,
          `WHAT NEEDS DOING\n${brief.job}`,
          `SCOPE & MATERIALS\n${brief.scope || 'To be discussed'}`,
          `ACCESS & USEFUL DETAILS\n${brief.access || 'To be discussed'}`,
          `STILL TO BE AGREED\n${brief.agreement || 'To be discussed'}`,
          'A starting point for discussion, not a quote, booking or professional diagnosis.'
        ].join('\n\n');
      }
      $('copy-button').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(preparedText());
          clearTimeout(copyTimer);
          $('copy-label').textContent = 'Copied to clipboard';
          notify('Copied. Paste it into a message to anyone you like.');
          copyTimer = setTimeout(() => $('copy-label').textContent = 'Copy my brief', 3000);
        } catch {
          $('copy-text').value = preparedText();
          $('copy-dialog').showModal();
          $('copy-text').focus();
          $('copy-text').select();
        }
      });
      $('close-copy').addEventListener('click', () => $('copy-dialog').close());
      $('email-button').addEventListener('click', () => {
        const url = 'mailto:?subject=' + encodeURIComponent('Job enquiry — ' + brief.title) + '&body=' + encodeURIComponent(preparedText());
        if (url.length > 1900) {
          notify('Your brief is too long for an email link. Copy it and paste it into an email instead.');
          return;
        }
        window.location.href = url;
        notify('Opening your email app. Add who it’s for and check it before sending. If nothing opens, copy your brief instead.');
      });
      $('download-button').addEventListener('click', () => {
        closeExport(true);
        const url = URL.createObjectURL(new Blob([preparedText()], { type: 'text/plain;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'hobwell-job-brief.txt';
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        notify('Downloading. Keep it for when you talk to a professional.');
      });
      $('print-button').addEventListener('click', () => {
        closeExport(true);
        const popup = window.open('', '_blank', 'width=850,height=950');
        if (!popup) { notify('The print window was blocked. Allow pop-ups, or download your brief instead.'); return; }
        const doc = popup.document;
        doc.title = 'Hobwell — Job brief';
        doc.documentElement.lang = 'en';
        const main = doc.createElement('main');
        main.style.cssText = 'max-width:46rem;margin:3rem auto;padding:1.5rem;color:#293E35;font-family:Arial,sans-serif;font-size:1rem;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere';
        main.textContent = preparedText();
        doc.body.append(main);
        popup.focus();
        setTimeout(() => {
          if (!popup.closed) {
            try { popup.print(); } catch { notify('Printing is unavailable. Download your brief instead.'); }
          }
        }, 300);
        notify('Choose a printer, or Save as PDF. Nothing is sent.');
      });

      let questionAnimation;
      $('questions-button').addEventListener('click', () => {
        if (questionAnimation) questionAnimation.finish();
        const content = $('questions-content');
        const open = $('questions-button').getAttribute('aria-expanded') !== 'true';
        $('questions-button').setAttribute('aria-expanded', String(open));
        $('questions-button').querySelector('svg')?.classList.toggle('rotate-45', open);
        if (open) {
          content.classList.remove('hidden');
          questionAnimation = animate(content, [{ height: '0', opacity: 0 }, { height: content.scrollHeight + 'px', opacity: 1 }]);
        } else {
          questionAnimation = animate(content, [{ height: content.scrollHeight + 'px', opacity: 1 }, { height: '0', opacity: 0 }]);
          if (questionAnimation) questionAnimation.finished.then(() => content.classList.add('hidden')).catch(() => {});
          else content.classList.add('hidden');
        }
      });

      // The old page's own phone menu; the shared header has its own (lib/pages/shell.ts).
      const menuButton = $('menu-button');
      if (menuButton && $('mobile-menu')) {
      function closeMenu() {
        $('mobile-menu').classList.add('hidden');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Open menu');
      }
      menuButton.addEventListener('click', () => {
        const open = menuButton.getAttribute('aria-expanded') !== 'true';
        if (!open) { closeMenu(); return; }
        $('mobile-menu').classList.remove('hidden');
        menuButton.setAttribute('aria-expanded', 'true');
        menuButton.setAttribute('aria-label', 'Close navigation');
        animate($('mobile-menu'), [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 240 });
      });
      $('mobile-menu').addEventListener('click', event => { if (event.target.closest('a,button')) closeMenu(); });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') { closeMenu(); menuButton.focus(); }
      });
      }

      // "Pass this job on" links (/pass/<id> → /brief?via=…&service=…): a tradesperson who couldn't take the job
      // sent the customer here. Start a fresh brief for the suggested trade, unless they're already writing one in
      // this tab, say who passed it on, and send the referrer with the brief.
      const REFERRAL_KEY = 'hobwell:referred-by';
      const REQUEST_KEY = 'hobwell:requested-trade';
      let requestedTrade = null;
      let referral = null;
      let startFresh = false;
      try {
        const params = new URLSearchParams(location.search);
        const via = params.get('via');
        if (via && /^hw_[A-Za-z0-9_-]{16}$/.test(via)) {
          referral = { id: via };
          sessionStorage.setItem(REFERRAL_KEY, JSON.stringify(referral));
          if (!sessionStorage.getItem(key)) {
            const service = params.get('service');
            if (services.includes(service)) brief.service = service;
            Object.assign(brief, { title: '', job: '', scope: '', access: '', timing: 'To be discussed', range: null, checks: [false, false, false], agreement: 'Final scope, parts, total price including VAT, and a suitable visit time. Please confirm any call-out or minimum charge before the visit.' });
            startFresh = true;
          }
          history.replaceState(null, '', location.pathname);
        } else {
          referral = JSON.parse(sessionStorage.getItem(REFERRAL_KEY) || 'null');
          // Links like /brief?service=Handyman (e.g. "what's next" after a sign-off) pick the trade, unless a draft is in progress.
          const service = params.get('service');
          if (service && services.includes(service) && !sessionStorage.getItem(key)) brief.service = service;
        }
      } catch {}
      // "Ask this business for a quote" (/brief?for=<public id>, from its Hobwell record): the brief goes to that
      // business first. Kept for this tab until the brief is sent.
      try {
        const params = new URLSearchParams(location.search);
        const wanted = params.get('for');
        if (wanted && /^hw_[A-Za-z0-9_-]{16}$/.test(wanted)) {
          requestedTrade = { id: wanted };
          sessionStorage.setItem(REQUEST_KEY, JSON.stringify(requestedTrade));
          params.delete('for');
          params.delete('service');
          history.replaceState(null, '', location.pathname + (params.toString() ? `?${params}` : '') + location.hash);
        } else {
          requestedTrade = JSON.parse(sessionStorage.getItem(REQUEST_KEY) || 'null');
        }
      } catch {}
      if (requestedTrade) {
        fetch('/api/pass/' + encodeURIComponent(requestedTrade.id)).then(r => (r.ok ? r.json() : null)).then(who => {
          if (!who) { requestedTrade = null; try { sessionStorage.removeItem(REQUEST_KEY); } catch {} return; }
          requestedTrade.name = who.name;
          $('referral-note').querySelector('span').textContent = `This job goes to ${who.name} first. If they can’t quote within 2 days, Hobwell asks up to 2 other checked professionals nearby. Your contact details stay private until you choose.`;
          $('referral-note').hidden = false;
          icons();
        }).catch(() => {});
      }

      if (referral && !requestedTrade) {
        fetch('/api/pass/' + encodeURIComponent(referral.id)).then(r => (r.ok ? r.json() : null)).then(who => {
          if (!who) { referral = null; try { sessionStorage.removeItem(REFERRAL_KEY); } catch {} return; }
          $('referral-note').querySelector('span').textContent = `${who.name} couldn’t take this job, so they passed it to Hobwell. Describe what you need and we’ll find checked local professionals who can.`;
          $('referral-note').hidden = false;
          icons();
        }).catch(() => {});
      }

      if ($('year')) $('year').textContent = new Date().getFullYear();
      // The "Start from a common job" row: popular jobs as chips, the rest in a list.
      if (STARTERS.length) {
        const label = s => `${s.title} · £${s.range[0].toLocaleString('en-GB')}–£${s.range[1].toLocaleString('en-GB')}`;
        const popular = POPULAR.map(slug => STARTERS.find(s => s.slug === slug)).filter(Boolean);
        // Job cards: the name, then the typical price on its own line (runs/2027-01-01-brief-design.md).
        const esc = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
        $('starters-list').innerHTML = popular.map(s => `<button type="button" data-starter="${s.slug}" class="chip job-card"><span class="job-card-title">${esc(s.title)}</span><span class="job-card-price">Typically £${s.range[0].toLocaleString('en-GB')} to £${s.range[1].toLocaleString('en-GB')}</span></button>`).join('');
        const rest = STARTERS.filter(s => !POPULAR.includes(s.slug));
        const more = $('starters-more');
        more.add(new Option('Choose a job…', ''));
        // The popular jobs too: the chips above are hidden when someone arrives with a job from the homepage.
        if (popular.length) {
          const group = document.createElement('optgroup');
          group.label = 'Popular';
          popular.forEach(s => group.appendChild(new Option(label(s), s.slug)));
          more.appendChild(group);
        }
        services.forEach(service => {
          const jobs = rest.filter(s => s.service === service);
          if (!jobs.length) return;
          const group = document.createElement('optgroup');
          group.label = service;
          jobs.forEach(s => group.appendChild(new Option(label(s), s.slug)));
          more.appendChild(group);
        });
        const choose = slug => {
          const s = STARTERS.find(x => x.slug === slug);
          if (!s) return;
          if (userEdited && !confirm('Replace what you’ve written with this job? You can change everything afterwards.')) return;
          applyStarter(s);
          render();
          save();
          shrinkStarters();
          notify('Filled in. Add your postcode, check it, then send.');
          $('brief-view').scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block: 'start' });
        };
        $('starters-list').addEventListener('click', event => {
          const button = event.target.closest('[data-starter]');
          if (button) choose(button.dataset.starter);
        });
        more.addEventListener('change', () => {
          if (more.value) choose(more.value);
          more.value = '';
        });
        $('edit-form').addEventListener('input', () => { userEdited = true; });
        // Arrived with a job of their own (typed on the homepage, or a draft in progress): their job comes first, so
        // the common jobs shrink to one list instead of a screenful of suggestions above it.
        const shrinkStarters = () => {
          $('starters-head').hidden = true;
          $('starters-list').hidden = true;
          $('starters-more-label').textContent = 'Not quite right? Start from a common job instead';
        };
        // After a common job is chosen, or on return with a brief, the visitor's own job comes first (Q-050, CJ-071).
        if ((userEdited && !starterApplied) || ((brief.title || brief.job) && brief.job !== EXAMPLE_JOB)) shrinkStarters();
        // Once a job is written here too, it comes first (chapter 28, Y-073; walked on a computer, 1 Jan 2027).
        document.addEventListener('hobwell:brief-saved', () => { if (userEdited) shrinkStarters(); });
        $('starters').hidden = false;
      }

      if (!hadDraft && !startFresh && brief.job === EXAMPLE_JOB) {
        // Nothing assumed on a first visit (chapter 35, CJ-036): no trade chosen unless the link chose one (?service=),
        // so a job is never sent to the wrong trades; timing "To be discussed" rather than a guessed week.
        const linkService = new URLSearchParams(location.search).get('service');
        Object.assign(brief, { title: '', job: '', scope: '', access: '', location: '', range: null, checks: [false, false, false], service: services.includes(linkService) ? linkService : '', timing: 'To be discussed' });
      }
      document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
        Object.assign(brief, JSON.parse(JSON.stringify(EXAMPLE)));
        userEdited = false;
        render();
        save();
        $('brief-view').scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block: 'start' });
        $('example-note').focus?.();
      }));
      render();
      save();
      icons();
      if (startFresh) setTimeout(() => openEditor(document.querySelector('[data-edit]')), 300);
      if (starterApplied && !startFresh) notify('Filled in. Add your postcode, check it, then send.');

      if ('IntersectionObserver' in window) {
        let order = 0;
        const observer = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            observer.unobserve(entry.target);
            animate(entry.target, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 650, delay: Math.min(order++ * 55, 220), fill: 'backwards' });
          });
        }, { threshold: .08 });
        // Phones and tablets show sections as they are: fading in mid-scroll feels like the page is still loading.
          if (!matchMedia('(max-width: 767px), (pointer: coarse)').matches) document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
      }

// ---- Part 3 ----
      (() => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
        const effects = new Set();
        function play(element, frames, options) {
          if (reduced.matches || !element.animate) return;
          const effect = element.animate(frames, options);
          effects.add(effect);
          effect.onfinish = effect.oncancel = () => effects.delete(effect);
        }
        reduced.addEventListener('change', () => {
          if (reduced.matches) effects.forEach(effect => effect.cancel());
        });
        ['service-button', 'timing-button', 'export-button'].forEach(id => {
          const button = document.getElementById(id);
          const panel = document.getElementById(button.getAttribute('aria-controls'));
          new MutationObserver(() => {
            if (button.getAttribute('aria-expanded') !== 'true') return;
            Array.from(panel.querySelectorAll('button')).slice(0, 8).forEach((option, index) => {
              play(option, [
                { opacity: 0, transform: 'translateY(-5px)' },
                { opacity: 1, transform: 'translateY(0)' }
              ], { duration: 260, delay: index * 24, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
            });
          }).observe(button, { attributes: true, attributeFilter: ['aria-expanded'] });
        });
        document.querySelectorAll('#copy-button, #email-button, #edit-form button[type="submit"]').forEach(button => {
          button.addEventListener('pointerdown', () => {
            play(button, [{ scale: '1' }, { scale: '.97' }, { scale: '1' }], {
              duration: 280, easing: 'cubic-bezier(.22,1,.36,1)'
            });
          });
        });
        const paper = document.getElementById('brief-paper');
        if ('IntersectionObserver' in window && !matchMedia('(max-width: 767px), (pointer: coarse)').matches) {
          const observer = new IntersectionObserver(entries => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            observer.disconnect();
            paper.querySelectorAll('section').forEach((section, index) => {
              play(section, [
                { opacity: 0, transform: 'translateY(10px)' },
                { opacity: 1, transform: 'translateY(0)' }
              ], { duration: 550, delay: 120 + index * 65, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
            });
          }, { threshold: .15 });
          observer.observe(paper);
        }
      })();

// ---- Anything stopping you? ----
      // One-question visitor survey (lib/visitor-feedback.ts). Shown once per visit, after a minute on the page,
      // only to people who haven't sent their job. Never takes focus; one tap closes it.
      (() => {
        const KEY = 'hobwell-question-brief-not-sent';
        const ANSWERS = [
          ['just-looking', 'Just looking for now'],
          ['price', 'The price or fee'],
          ['account', 'Making an account'],
          ['details', 'Sharing my details'],
          ['unclear', 'What happens next'],
          ['other', 'Something else'],
        ];
        try { if (sessionStorage.getItem(KEY)) return; } catch { return; }
        const remember = value => { try { sessionStorage.setItem(KEY, value); } catch {} };
        const chip = 'chip';

        // Asked only after a minute with no typing or tapping, and never over the job editor (A-065, CJ-048, Q-008).
        let lastActivity = Date.now();
        ['keydown', 'pointerdown', 'input'].forEach(type => document.addEventListener(type, () => { lastActivity = Date.now(); }, { capture: true, passive: true }));
        const waiting = setInterval(() => {
          if (window.hobwellBriefSent) { clearInterval(waiting); return; }
          if (document.hidden || document.getElementById('editor')?.open || Date.now() - lastActivity < 60_000) return;
          clearInterval(waiting);
          ask();
        }, 5_000);
        function ask() {
          const card = document.createElement('section');
          card.id = 'visitor-question';
          card.setAttribute('aria-labelledby', 'visitor-question-title');
          card.className = 'visitor-card stack gap-2';
          card.innerHTML = `
            <div class="visitor-card-head">
              <h2 id="visitor-question-title" class="h4">Quick question: is anything stopping you sending this today?</h2>

              <button type="button" data-close class="icon-btn" aria-label="Close the question"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.75" d="M6 6l12 12M18 6L6 18"/></svg></button>
            </div>
            <p class="small">Anonymous, and only the Hobwell team reads it.</p>
            <div data-step="choose" class="chip-grid">${ANSWERS.map(([key, label]) => `<button type="button" data-answer="${key}" class="${chip}">${label}</button>`).join('')}</div>
            <form data-step="note" hidden class="field stack gap-1">
              <label for="visitor-question-note">Anything you’d like to add? <span class="hint">(optional)</span></label>
              <p class="hint" id="visitor-question-hint">Leave out your name and contact details.</p><textarea id="visitor-question-note" maxlength="300" rows="2" aria-describedby="visitor-question-hint"></textarea>
              <div class="qc-actions">
                <button type="submit" class="btn btn-secondary btn-sm">Send</button>
                <button type="button" data-skip class="plain link link-tap">Skip</button>
              </div>
            </form>
            <p data-step="thanks" hidden role="status" class="small">Thank you. That really helps.</p>`;
          document.body.appendChild(card);

          let answer = null;
          const close = () => card.remove();
          const send = async note => {
            card.querySelector('[data-step="note"]').hidden = true;
            card.querySelector('[data-step="thanks"]').hidden = false;
            remember('answered');
            setTimeout(close, 2200);
            await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'brief-not-sent', answer, note }) }).catch(() => {});
          };
          card.querySelector('[data-close]').addEventListener('click', () => { remember('closed'); close(); });
          card.querySelector('[data-step="choose"]').addEventListener('click', event => {
            const button = event.target.closest('[data-answer]');
            if (!button) return;
            answer = button.dataset.answer;
            card.querySelector('[data-step="choose"]').hidden = true;
            const form = card.querySelector('[data-step="note"]');
            form.hidden = false;
            form.querySelector('label').firstChild.textContent = `${button.textContent}. Anything you’d like to add? `;
          });
          card.querySelector('[data-skip]').addEventListener('click', () => send(''));
          card.querySelector('[data-step="note"]').addEventListener('submit', event => {
            event.preventDefault();
            event.submitter && (event.submitter.disabled = true);
            send(card.querySelector('textarea').value.trim());
          });
        }
      })();
