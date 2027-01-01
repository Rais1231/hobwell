// Sign in and create an account, on the new design (lib/pages/auth-page.ts). The behaviour is the product's and is
// unchanged from the live sign-in: the same API calls, the hidden anti-bot field, the claim hand-off, trade account
// creation, the one-ID conversion pair, the safe "next" redirect and the error mapping. Only the page around it is new.
(() => {
  const $ = id => document.getElementById(id);
  const signUp = document.body.dataset.authMode === 'sign-up';
  const formOpenedAt = performance.now();
  const params = new URLSearchParams(location.search);
  const rawNext = params.get('next') || '';
  // Only ever return to a page on this site.
  const next = /^\/(?![\/\\])[^\s]*$/.test(rawNext) ? rawNext : '/account';
  const withNext = path => (rawNext && next === rawNext ? `${path}?next=${encodeURIComponent(next)}` : path);
  const form = $('auth-form');
  const submit = $('auth-submit');
  const submitLabel = () => (signUp ? (isTrade() ? 'Create business account' : 'Create account') : 'Sign in');

  const destination = async () => {
    if (next !== '/account') return next;
    try {
      const res = await fetch('/api/trade/account', { credentials: 'same-origin', cache: 'no-store' });
      const data = res.ok ? await res.json() : null;
      if (data && data.trade) {
        try { sessionStorage.setItem('hobwell:kind', 'trade'); } catch {}
        return '/trade';
      }
    } catch {}
    return next;
  };

  fetch('/api/auth/get-session', { credentials: 'same-origin', cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(async d => { if (d && d.user) location.replace(await destination()); })
    .catch(() => {});

  const isTrade = () => document.querySelector('input[name="kind"]:checked')?.value === 'trade';
  const syncKind = () => {
    if (!signUp) return;
    $('trade-fields').hidden = !isTrade();
    $('kind-value').textContent = isTrade()
      ? 'Step 1 of 3: your business. Next, your ID and insurance for us to check, then a card. Free to join: you pay a fee only when a homeowner chooses your quote.'
      : 'Free. Save the companies you check and see them again any time.';
    submit.textContent = submitLabel();
  };

  if (signUp) {
    const number = (params.get('claim') || '').toUpperCase().replace(/\s+/g, '');
    if (/^(\d{8}|[A-Z]{2}\d{6})$/.test(number)) {
      try { localStorage.setItem('hobwell-claim', JSON.stringify({ n: number, at: Date.now() })); } catch {}
      $('auth-claim').textContent = `You’re claiming company ${number}. Create a business account and we’ll add it to your profile. Once we’ve checked your ID and insurance, its company check shows that.`;
      $('auth-claim').hidden = false;
      document.querySelector('input[name="kind"][value="trade"]').checked = true;
      try { window.va && window.va('event', { name: 'Claim started' }); } catch {}
    }
    if (params.get('as') === 'trade') document.querySelector('input[name="kind"][value="trade"]').checked = true;
    document.querySelectorAll('input[name="kind"]').forEach(input => input.addEventListener('change', syncKind));
    $('auth-switch').href = withNext('/sign-in');
  } else {
    $('auth-switch').href = withNext('/sign-up');
    if (/^\/trade(?:[/?#]|$)/.test(next)) $('auth-lead').textContent = 'See your jobs and send quotes.';
  }
  if (rawNext.startsWith('/check/')) $('auth-lead').textContent = signUp ? 'Create a free account to save this company.' : 'Sign in to save this company.';

  $('toggle-password').addEventListener('click', event => {
    const field = $('auth-password');
    const show = field.type === 'password';
    field.type = show ? 'text' : 'password';
    event.currentTarget.textContent = show ? 'Hide password' : 'Show password';
    event.currentTarget.setAttribute('aria-pressed', String(show));
  });

  const fail = (message, field) => {
    $('auth-error').textContent = message ? 'Error: ' + message : '';
    form.classList.toggle('has-error', Boolean(message));
    form.querySelectorAll('input, select').forEach(input => input.removeAttribute('aria-invalid'));
    if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const name = signUp ? $('auth-name').value.trim() : '';
    const email = $('auth-email').value.trim();
    const password = $('auth-password').value;
    const business = signUp ? $('auth-business').value.trim() : '';
    const tradeType = signUp ? $('auth-trade').value : '';
    if (signUp && isTrade() && business.length < 2) return fail('Enter your business name.', $('auth-business'));
    if (signUp && isTrade() && !tradeType) return fail('Choose your trade.', $('auth-trade'));
    if (signUp && !name) return fail('Enter your name.', $('auth-name'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter an email address, like name@example.com.', $('auth-email'));
    if (password.length < 8) return fail(signUp ? 'Your password needs at least 8 characters.' : 'Enter your password.', $('auth-password'));
    fail('');

    submit.disabled = true;
    submit.textContent = signUp ? 'Creating your account…' : 'Signing in…';
    try {
      const response = await fetch(signUp ? '/api/auth/sign-up/email' : '/api/auth/sign-in/email', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signUp
          ? { name, email, password, callbackURL: '/account?verified=1', website: $('auth-website').value, formTime: Math.round(performance.now() - formOpenedAt) }
          : { email, password, rememberMe: true }),
      });
      if (response.ok) {
        const conversionId = 'reg-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
        if (signUp && isTrade()) {
          const created = await fetch('/api/trade/account', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ businessName: business, tradeType, conversionId, source: window.hobwellSource?.() ?? null }),
          }).catch(() => null);
          if (created && created.ok) {
            try { sessionStorage.setItem('hobwell:kind', 'trade'); } catch {}
            window.hobwellConversion?.('CompleteRegistration', { content_name: 'Trade account' }, { defer: true, id: conversionId });
            location.href = next === '/account' ? '/trade' : next;
            return;
          }
          // The account exists but the business details didn't save: /trade asks for them again (its setup form),
          // rather than landing a trade on a homeowner page with no word of what happened (chapter 36, GJ-085).
          location.href = '/trade';
          return;
        }
        if (signUp && !isTrade()) {
          window.hobwellConversion?.('CompleteRegistration', { content_name: 'Homeowner account' }, { defer: true, id: conversionId });
          await fetch('/api/conversions/registration', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conversionId }) }).catch(() => {});
        }
        location.href = await destination();
        return;
      }
      const problem = await response.json().catch(() => null);
      if (problem && problem.code === 'PASSWORD_COMPROMISED') fail('That password has appeared in a data breach elsewhere, so it isn’t safe. Choose a different one.', $('auth-password'));
      else if (problem && problem.code === 'INVALID_ORIGIN') fail('This page can’t sign you in from this address. Open hobwell.co.uk directly and try again.');
      else if (response.status === 403) fail('We couldn’t confirm you’re a person. Refresh the page and try again.');
      else if (response.status === 429) fail('Too many tries. Wait a minute and try again.');
      else if (signUp) fail('We couldn’t create an account with those details. If you already have one, sign in instead.');
      else fail('That email and password don’t match. Check them and try again.', $('auth-password'));
    } catch {
      fail('Something went wrong. Check your connection and try again.');
    }
    submit.disabled = false;
    submit.textContent = submitLabel();
  });

  syncKind();
})();
