// Forgotten password and choose a new password, on the new design (lib/pages/password-pages.ts). Behaviour unchanged
// from the live reset page: the same two API calls, the same reply whether or not an email has an account, the
// one-time token kept out of the address bar, and the same error mapping.
(() => {
  const $ = id => document.getElementById(id);
  const mode = document.body.dataset.resetMode;
  const params = new URLSearchParams(location.search);
  const token = params.get('token');
  const show = id => { ['request', 'sent', 'choose', 'done', 'expired'].forEach(s => { const el = $('state-' + s); if (el) el.hidden = s !== id; }); const h = $('state-' + id)?.querySelector('h1'); if (h) h.focus(); };
  const error = (form, field, message) => {
    form.querySelector('.error').textContent = message ? 'Error: ' + message : '';
    form.classList.toggle('has-error', Boolean(message));
    if (field) { field.toggleAttribute('aria-invalid', Boolean(message)); if (message) field.focus(); }
  };
  const busy = (button, on, text) => { button.disabled = on; button.textContent = text; };

  if (mode === 'reset') {
    if (!token || params.get('error')) show('expired');
    else { history.replaceState(null, '', location.pathname); show('choose'); }
  } else {
    show('request');
  }

  $('request-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = $('reset-email');
    const email = field.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error(form, field, 'Enter an email address, like name@example.com.');
    error(form, field, '');
    const button = form.querySelector('button[type="submit"]');
    busy(button, true, 'Sending…');
    try {
      const response = await fetch('/api/auth/request-password-reset', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, redirectTo: `${location.origin}/reset-password` }),
      });
      if (response.status === 429) error(form, null, 'Too many requests. Wait a few minutes and try again.');
      else { $('sent-email').textContent = email; show('sent'); }
    } catch {
      error(form, null, 'Something went wrong. Check your connection and try again.');
    }
    busy(button, false, 'Send the link');
  });

  $('send-again')?.addEventListener('click', () => { show('request'); $('reset-email').select(); });

  $('toggle-new-password')?.addEventListener('click', event => {
    const field = $('new-password');
    const reveal = field.type === 'password';
    field.type = reveal ? 'text' : 'password';
    event.currentTarget.textContent = reveal ? 'Hide password' : 'Show password';
    event.currentTarget.setAttribute('aria-pressed', String(reveal));
  });

  $('choose-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = $('new-password');
    const newPassword = field.value;
    if (newPassword.length < 8) return error(form, field, 'Your password needs at least 8 characters.');
    error(form, field, '');
    const button = form.querySelector('button[type="submit"]');
    busy(button, true, 'Saving…');
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword, token }),
      });
      if (response.ok) { show('done'); return; }
      const problem = await response.json().catch(() => null);
      if (problem && problem.code === 'PASSWORD_COMPROMISED') error(form, field, 'That password has appeared in a data breach elsewhere, so it isn’t safe. Choose a different one.');
      else if (response.status === 400) show('expired');
      else error(form, null, response.status === 429 ? 'Too many tries. Wait a minute and try again.' : 'That didn’t work. Try again.');
    } catch {
      error(form, null, 'Something went wrong. Check your connection and try again.');
    }
    busy(button, false, 'Save new password');
  });
})();
