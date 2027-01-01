// The account home on the new design (lib/pages/account-page.ts). The data and actions are the product's and are
// unchanged from the live account page: saved companies (/api/account/saved), the latest job (/api/briefs), family
// helpers (/api/helpers, lib/family-helpers.ts), email confirmation, sign out and deleting the account.
(() => {
  const $ = id => document.getElementById(id);
  const esc = text => String(text ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const KEEP_UPPER = new Set(['LLP', 'UK', 'CIC', 'UPVC', 'GB', 'HVAC']);
  // Keep in step with niceName in lib/check/public-report.ts.
  const SMALL_WORDS = new Set(['AND', 'OF', 'THE', 'IN', 'ON', 'AT', 'TO']);
  const niceName = name => String(name).split(/(\s+|-|\/|&)/).map((word, i) => {
    if (!/[A-Z]/.test(word)) return word;
    if (i > 0 && SMALL_WORDS.has(word)) return word.toLowerCase();
    if (KEEP_UPPER.has(word)) return word;
    if (word === 'PLC') return 'plc';
    if (word === 'LTD') return 'Ltd';
    if (/^([A-Z]\.){2,}[A-Z]?\.?$/.test(word) || (/^[B-DF-HJ-NP-TV-XZ]{2,5}$/.test(word) && !/^(MR|MRS|MS|DR)$/.test(word))) return word;
    return word.charAt(0) + word.slice(1).toLowerCase();
  }).join('');
  // The site's colour code (C-018): green fine, amber ask first, red serious.
  const VERDICT = { 'In good standing': 'is-clear', 'Ask questions first': 'is-ask', 'Serious warning signs': 'is-serious' };
  const longDate = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const countOf = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const pounds = pence => `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: pence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const helperToken = new URLSearchParams(location.search).get('helper');
  const toSignIn = () => location.replace(`/sign-in?next=${encodeURIComponent(helperToken ? `/account?helper=${helperToken}` : '/account')}`);
  let savedItems = [];

  function summarise(items) {
    const count = items.length;
    if (!count) { $('account-summary').textContent = 'Save a company when you check it, and it’ll be here to check again.'; return; }
    const asks = items.filter(item => item.verdict && item.verdict !== 'In good standing').length;
    $('account-summary').textContent = `${countOf(count, 'saved company', 'saved companies')}.` + (asks ? ` ${asks === 1 ? 'One needs' : `${asks} need`} questions before you pay.` : '');
  }

  function renderSaved(items) {
    $('saved-list').innerHTML = items.map(item => `
      <li class="saved-row" data-number="${esc(item.number)}">
        <div class="stack gap-1">
          <a class="link saved-name" href="/check/${encodeURIComponent(item.number)}">${esc(niceName(item.name))}</a>
          <p class="small">Company ${esc(item.number)} · saved ${esc(longDate(item.savedAt))}</p>
        </div>
        <div class="saved-actions">
          ${item.verdict ? `<span class="badge ${VERDICT[item.verdict] || 'is-ask'}">${esc(item.verdict)}</span>` : ''}
          <a class="link" href="/check/${encodeURIComponent(item.number)}#watch">Watch<span class="sr-only"> ${esc(niceName(item.name))} for changes</span></a>
          <button type="button" class="plain link" data-remove="${esc(item.number)}">Remove<span class="sr-only"> ${esc(niceName(item.name))}</span></button>
        </div>
      </li>`).join('');
    $('saved-empty').hidden = items.length > 0;
    $('saved-list').hidden = items.length === 0;
    savedItems = items;
    summarise(items);
  }

  function jobStatus(brief) {
    const quotes = brief.quotes || [];
    const chosen = quotes.find(q => q.status === 'chosen' || q.status === 'awaiting_fee');
    if (chosen) return `You chose ${chosen.businessName || 'a professional'}${chosen.pence ? ` at ${pounds(chosen.pence)}` : ''}.`;
    if (quotes.length) return `${countOf(quotes.length, 'quote', 'quotes')} to compare.`;
    if (brief.status === 'unmatched') return 'Finding checked professionals who cover the area.';
    return brief.sentTo ? `Sent to ${countOf(brief.sentTo, 'checked professional', 'checked professionals')}. Waiting for quotes.` : 'Sending to checked professionals.';
  }

  async function loadJobs() {
    let briefs = [];
    try {
      const response = await fetch('/api/briefs', { credentials: 'same-origin', cache: 'no-store' });
      if (response.ok) briefs = (await response.json()).briefs || [];
    } catch {}
    if (!briefs.length) return;
    const latest = [...briefs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    $('job-title').textContent = latest.title;
    $('job-meta').textContent = [latest.ref, latest.location].filter(Boolean).join(' · ') + (briefs.length > 1 ? ` · ${countOf(briefs.length - 1, 'other job', 'other jobs')}` : '');
    $('job-status').textContent = jobStatus(latest);
    $('jobs').hidden = false;
  }

  function showVerification(user) {
    const params = new URLSearchParams(location.search);
    const linkFailed = params.has('error');
    const justConfirmed = params.get('verified') === '1' && !linkFailed;
    if (params.has('verified') || linkFailed) history.replaceState(null, '', location.pathname);
    if (user.emailVerified) { $('verified-notice').hidden = !justConfirmed; return; }
    $('verify-email').textContent = user.email;
    $('verify-notice').hidden = false;
    if (linkFailed) $('verify-status').textContent = 'That link didn’t work or has expired. Send yourself a new one.';
    $('verify-resend').addEventListener('click', async () => {
      const button = $('verify-resend');
      button.disabled = true;
      $('verify-status').textContent = 'Sending…';
      try {
        const response = await fetch('/api/auth/send-verification-email', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: user.email, callbackURL: '/account?verified=1' }) });
        $('verify-status').textContent = response.ok ? 'Sent. Check your inbox, and your junk folder.' : response.status === 429 ? 'You’ve asked for a few links already. Try again later.' : 'That didn’t send. Try again.';
      } catch {
        $('verify-status').textContent = 'Something went wrong. Check your connection and try again.';
      }
      button.disabled = false;
    });
  }

  // Family helpers: helpers only ever see; every job action stays with the homeowner.
  const HELPER_ERRORS = {
    'bad-email': 'Enter an email address, like name@example.com.',
    self: 'That’s your own email. Enter the email of the person you’d like to help you.',
    'already-helper': 'They’re already your helper.',
    'too-many': 'You can have up to 3 helpers. Remove one to add someone new.',
    'rate-limited': 'You’ve sent a few invitations today. Try again tomorrow.',
    'bad-link': 'That invitation has already been used or isn’t valid. Ask them to send a new one.',
    expired: 'That invitation has expired. Ask them to send a new one from their account.',
    'wrong-account': 'That invitation was sent to a different email. Sign in with the email it was sent to.',
  };
  const helperPost = async body => {
    const response = await fetch('/api/helpers', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (response.status === 401) { toSignIn(); throw new Error('signed-out'); }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'failed');
    return data;
  };

  function renderHelpers(data) {
    const STATUS = { active: 'Can see your jobs', invited: 'Invitation sent', expired: 'Invitation expired' };
    const helpers = data.helpers || [];
    $('helper-list').innerHTML = helpers.map(h => `
      <li class="saved-row">
        <div class="stack gap-1"><span class="saved-name">${esc(h.email)}</span><p class="small">${esc(STATUS[h.status] || h.status)} ${esc(h.status === 'active' ? 'since' : 'on')} ${esc(longDate(h.since))}</p></div>
        <div class="saved-actions">
          ${h.status !== 'active' ? `<button type="button" class="plain link" data-helper-resend="${esc(h.email)}">Send again<span class="sr-only"> to ${esc(h.email)}</span></button>` : ''}
          <button type="button" class="plain link" data-helper-remove="${esc(h.id)}">Remove<span class="sr-only"> ${esc(h.email)}</span></button>
        </div>
      </li>`).join('');
    $('helper-list').hidden = helpers.length === 0;
    const helping = data.helping || [];
    $('helping-wrap').hidden = helping.length === 0;
    $('helping-list').innerHTML = helping.map(p => `
      <li class="saved-row saved-row--wrap" data-helping="${esc(p.id)}">
        <div class="stack gap-1"><span class="saved-name">${esc(p.name || p.email)}</span><p class="small">${esc(p.email)}</p></div>
        <div class="saved-actions">
          <button type="button" class="plain link" data-helping-show="${esc(p.id)}" aria-expanded="false" aria-controls="helping-jobs-${esc(p.id)}">See their jobs</button>
          <button type="button" class="plain link" data-helper-remove="${esc(p.id)}" data-helping-name="${esc(p.name || p.email)}">Stop helping<span class="sr-only"> ${esc(p.name || p.email)}</span></button>
        </div>
        <div id="helping-jobs-${esc(p.id)}" class="helping-jobs" hidden></div>
      </li>`).join('');
  }

  function renderHelpingJobs(container, briefs) {
    if (!briefs.length) { container.innerHTML = '<p class="small">No jobs posted yet.</p>'; return; }
    container.innerHTML = `<ul class="stack gap-2">${briefs.map(brief => {
      const quotes = brief.quotes || [];
      const chosen = quotes.find(q => q.status === 'chosen');
      return `<li class="card stack gap-1">
        <p class="saved-name">${esc(brief.title)}</p>
        <p class="small">${esc([brief.ref, brief.location, `posted ${longDate(brief.createdAt)}`].filter(Boolean).join(' · '))}</p>
        <p>${esc(jobStatus(brief))}</p>
        ${quotes.length ? `<ul class="rows">${quotes.map(q => `<li class="quote-row"><span>${esc(q.businessName || q.label)}</span><span class="num-cell">${esc(pounds(q.pence))}</span></li>`).join('')}</ul>` : ''}
        ${chosen && chosen.contact && chosen.contact.phone ? `<p>Their phone: <a class="link" href="tel:${esc(chosen.contact.phone.replace(/[^\d+]/g, ''))}">${esc(chosen.contact.phone)}</a>${chosen.companyNumber ? ` · <a class="link" href="/check/${encodeURIComponent(chosen.companyNumber)}">Check the company</a>` : ''}</p>` : ''}
      </li>`;
    }).join('')}</ul>`;
  }

  async function loadHelpers() {
    if (helperToken) {
      history.replaceState(null, '', location.pathname + '#helpers');
      try {
        const data = await helperPost({ action: 'accept', token: helperToken });
        $('helper-notice').textContent = `You’re now a family helper for ${data.accepted}. Their jobs are under “People you help”.`;
        $('helper-notice').className = 'notice is-clear';
        $('helper-notice').hidden = false;
        renderHelpers(data);
        return;
      } catch (error) {
        if (error.message === 'signed-out') return;
        $('helper-notice').textContent = HELPER_ERRORS[error.message] || 'That invitation didn’t work. Try the link again.';
        $('helper-notice').className = 'notice is-ask';
        $('helper-notice').hidden = false;
      }
    }
    try {
      const response = await fetch('/api/helpers', { credentials: 'same-origin', cache: 'no-store' });
      if (response.ok) renderHelpers(await response.json());
    } catch {}
  }

  async function sendInvite(email) {
    const button = $('helper-form').querySelector('button[type="submit"]');
    button.disabled = true;
    $('helper-status').textContent = 'Sending…';
    try {
      renderHelpers(await helperPost({ action: 'invite', email }));
      $('helper-status').textContent = `Invitation sent to ${email}. It works for 14 days.`;
      $('helper-email').value = '';
    } catch (error) {
      if (error.message !== 'signed-out') $('helper-status').textContent = HELPER_ERRORS[error.message] || 'That didn’t send. Try again.';
    }
    button.disabled = false;
  }

  async function load() {
    const current = await fetch('/api/auth/get-session', { credentials: 'same-origin', cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => (d && d.user ? d : null)).catch(() => null);
    if (!current) return toSignIn();
    const firstName = String(current.user.name || '').trim().split(/\s+/)[0];
    $('page-title').textContent = firstName ? `Your account, ${firstName}` : 'Your account';
    $('settings-email').textContent = current.user.email;
    showVerification(current.user);
    fetch('/api/admin/credentials', { credentials: 'same-origin', cache: 'no-store' }).then(res => { if (res.ok) $('staff-link').hidden = false; }).catch(() => {});
    const jobs = loadJobs();
    const helpers = loadHelpers();
    try {
      const response = await fetch('/api/account/saved', { credentials: 'same-origin', cache: 'no-store' });
      if (response.status === 401) return toSignIn();
      renderSaved((await response.json()).items || []);
    } catch {
      renderSaved([]);
      $('saved-status').textContent = 'We couldn’t load your saved companies. Refresh the page to try again.';
    }
    await Promise.all([jobs, helpers]);
    $('account-loading').hidden = true;
    $('account').hidden = false;
    if (location.hash === '#helpers') $('helpers').scrollIntoView();
  }

  $('saved-list').addEventListener('click', async event => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    const number = button.dataset.remove;
    const row = button.closest('li');
    const name = row.querySelector('a').textContent;
    button.disabled = true;
    try {
      const response = await fetch(`/api/account/saved?n=${encodeURIComponent(number)}`, { method: 'DELETE', credentials: 'same-origin' });
      if (response.status === 401) return toSignIn();
      if (!response.ok) throw new Error('remove failed');
      row.remove();
      savedItems = savedItems.filter(item => item.number !== number);
      summarise(savedItems);
      $('saved-status').textContent = `${name} removed.`;
      if (!$('saved-list').children.length) { $('saved-empty').hidden = false; $('saved-list').hidden = true; }
    } catch {
      button.disabled = false;
      $('saved-status').textContent = 'That didn’t work. Try again.';
    }
  });

  $('helper-form').addEventListener('submit', event => {
    event.preventDefault();
    const email = $('helper-email').value.trim();
    if (!email) { $('helper-status').textContent = 'Enter their email address.'; $('helper-email').focus(); return; }
    sendInvite(email);
  });

  $('helpers').addEventListener('click', async event => {
    const resend = event.target.closest('[data-helper-resend]');
    if (resend) return sendInvite(resend.dataset.helperResend);
    const show = event.target.closest('[data-helping-show]');
    if (show) {
      const container = $(`helping-jobs-${show.dataset.helpingShow}`);
      const open = show.getAttribute('aria-expanded') === 'true';
      show.setAttribute('aria-expanded', String(!open));
      show.textContent = open ? 'See their jobs' : 'Hide their jobs';
      container.hidden = open;
      if (!open && !container.dataset.loaded) {
        container.innerHTML = '<p class="small">Loading their jobs…</p>';
        try {
          const response = await fetch(`/api/helpers?for=${encodeURIComponent(show.dataset.helpingShow)}`, { credentials: 'same-origin', cache: 'no-store' });
          if (!response.ok) throw new Error('failed');
          renderHelpingJobs(container, (await response.json()).briefs || []);
          container.dataset.loaded = '1';
        } catch {
          container.innerHTML = '<p class="small">We couldn’t load their jobs. Try again.</p>';
        }
      }
      return;
    }
    const remove = event.target.closest('[data-helper-remove]');
    if (!remove) return;
    const helping = remove.dataset.helpingName;
    if (!confirm(helping ? `Stop helping ${helping}? You won’t see their jobs any more.` : 'Remove this helper? They won’t see your jobs any more.')) return;
    remove.disabled = true;
    try {
      renderHelpers(await helperPost({ action: 'remove', id: Number(remove.dataset.helperRemove) }));
      $('helper-status').textContent = helping ? `You’ve stopped helping ${helping}.` : 'Helper removed.';
    } catch (error) {
      remove.disabled = false;
      if (error.message !== 'signed-out') $('helper-status').textContent = 'That didn’t work. Try again.';
    }
  });

  $('sign-out').addEventListener('click', async () => {
    $('sign-out').disabled = true;
    try { await fetch('/api/auth/sign-out', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch {}
    location.replace('/');
  });

  $('delete-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const password = $('delete-password').value;
    const fail = message => { $('delete-error').textContent = message ? 'Error: ' + message : ''; form.classList.toggle('has-error', Boolean(message)); };
    if (!password) { fail('Enter your password to confirm.'); $('delete-password').focus(); return; }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    fail('');
    try {
      const response = await fetch('/api/auth/delete-user', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      if (response.ok) { location.replace('/?account=deleted'); return; }
      fail(response.status === 429 ? 'Too many tries. Wait a minute.' : 'That password didn’t match. Your account hasn’t been deleted.');
    } catch {
      fail('Something went wrong. Your account hasn’t been deleted.');
    }
    button.disabled = false;
  });

  load();
})();
