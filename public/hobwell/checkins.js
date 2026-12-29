// Check-ins: a person's own list of things to look at every so often, with optional email nudges.
// Mounts into any element with data-checkins="home" or data-checkins="trade". All data comes from /api/reminders.
(() => {
  const root = document.querySelector('[data-checkins]');
  if (!root) return;
  const kind = root.dataset.checkins === 'trade' ? 'trade' : 'home';
  const esc = text => String(text ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const icons = () => window.lucide && lucide.createIcons({ attrs: { 'stroke-width': 1.5, 'aria-hidden': 'true' } });
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const nice = day => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const every = months => !months ? 'One-off' : months === 12 ? 'Every year' : months === 1 ? 'Every month' : months % 12 === 0 ? `Every ${months / 12} years` : `Every ${months} months`;
  let state = { emails: true, reminders: [] };
  let message = '';

  root.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F0F3E9] px-4 py-3">
      <span id="ci-email-label" class="text-[15px] leading-relaxed text-[#263E34]">Email me when something’s due</span>
      <button id="ci-emails" type="button" role="switch" aria-checked="true" aria-labelledby="ci-email-label" class="hb-switch"><span></span></button>
    </div>
    <p id="ci-status" role="status" aria-live="polite" class="mt-3 text-sm text-[#244B3D] empty:hidden"></p>
    <ul id="ci-list" class="mt-4 flex flex-col"></ul>
    <button id="ci-ics" type="button" hidden class="mt-4 inline-flex min-h-10 w-fit items-center gap-2 rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-4 text-sm text-[#244B3D] transition hover:border-[#929E73]"><i data-lucide="calendar-plus" class="h-4 w-4"></i>Add these to my calendar</button>
    <p id="ci-empty" hidden class="mt-4 rounded-2xl border border-dashed border-[#DDE2D5] p-5 text-[15px] leading-relaxed text-[#465245]">${kind === 'trade'
      ? 'Nothing yet. We add a reminder 30 days before a checked credential expires, and you can add your own below.'
      : 'Nothing yet. Plan your year in two minutes with <a href="/tools#tool-year" class="text-[#244B3D] underline decoration-[#929E73] underline-offset-4">Your home year</a>, or add your own below.'}</p>
    <form id="ci-form" class="mt-5 grid gap-3 rounded-2xl border border-[#DDE2D5] bg-[#FFFFFF] p-4 sm:grid-cols-[minmax(0,1fr)_10rem_9rem_auto] sm:items-end" novalidate>
      <label class="flex flex-col gap-1.5 text-sm text-[#465245]">What to check
        <input id="ci-title" maxlength="140" required placeholder="${kind === 'trade' ? 'e.g. Service the van' : 'e.g. Clear the gutters'}" class="w-full rounded-xl border border-[#DDE2D5] bg-[#FAF9F6] px-3 py-2.5 text-[15px] text-[#263E34] outline-none focus:border-[#929E73] focus:ring-2 focus:ring-[#E2E8D4]">
      </label>
      <label class="flex flex-col gap-1.5 text-sm text-[#465245]">When
        <input id="ci-date" type="date" required class="w-full rounded-xl border border-[#DDE2D5] bg-[#FAF9F6] px-3 py-2.5 text-[15px] text-[#263E34] outline-none focus:border-[#929E73] focus:ring-2 focus:ring-[#E2E8D4]">
      </label>
      <label class="flex flex-col gap-1.5 text-sm text-[#465245]">Repeat
        <select id="ci-repeat" class="w-full rounded-xl border border-[#DDE2D5] bg-[#FAF9F6] px-3 py-2.5 text-[15px] text-[#263E34] outline-none focus:border-[#929E73] focus:ring-2 focus:ring-[#E2E8D4]">
          <option value="">Just once</option><option value="1">Every month</option><option value="3">Every 3 months</option><option value="6">Every 6 months</option><option value="12" selected>Every year</option><option value="24">Every 2 years</option><option value="60">Every 5 years</option>
        </select>
      </label>
      <button type="submit" class="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#244B3D] px-5 text-sm text-[#FFFFFF] transition hover:bg-[#1B3B30] disabled:opacity-70"><i data-lucide="plus" class="h-4 w-4"></i>Add</button>
      <p id="ci-error" role="alert" class="text-sm text-[#7A2E22] empty:hidden sm:col-span-4"></p>
    </form>`;
  const $ = id => root.querySelector('#' + id);
  $('ci-date').value = today();

  function render() {
    const now = today();
    $('ci-emails').setAttribute('aria-checked', String(state.emails));
    $('ci-status').textContent = message;
    $('ci-empty').hidden = state.reminders.length > 0;
    $('ci-ics').hidden = state.reminders.length === 0;
    $('ci-list').innerHTML = state.reminders.map(r => {
      const due = r.dueOn <= now;
      return `<li class="flex flex-col gap-3 border-b border-[#DDE2D5] py-4 sm:flex-row sm:items-center sm:justify-between">
        <span class="min-w-0">
          <span class="block text-[15px] text-[#263E34]">${esc(r.title)}${r.automatic ? ' <span class="ml-1 rounded-full bg-[#F0F3E9] px-2 py-0.5 text-xs text-[#244B3D]">Automatic</span>' : ''}</span>
          <span class="mt-0.5 block text-sm ${due ? 'text-[#7A5A2B]' : 'text-[#465245]'}">${due ? 'Due now' : 'Due ' + esc(nice(r.dueOn))} · ${esc(every(r.repeatMonths))}</span>
          ${r.notes ? `<span class="mt-1 block text-sm leading-relaxed text-[#465245]">${esc(r.notes)}</span>` : ''}
        </span>
        <span class="flex shrink-0 gap-2">
          <button type="button" data-done="${r.id}" class="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-4 text-sm text-[#244B3D] transition hover:border-[#929E73]" aria-label="Mark ${esc(r.title)} done"><i data-lucide="check" class="h-4 w-4"></i>Done</button>
          <button type="button" data-remove="${r.id}" class="inline-flex min-h-10 items-center rounded-full px-3 text-sm text-[#465245] underline decoration-[#DDE2D5] underline-offset-4 hover:text-[#263E34]" aria-label="Remove ${esc(r.title)}">Remove</button>
        </span>
      </li>`;
    }).join('');
    icons();
  }

  async function call(body) {
    const res = await fetch('/api/reminders', { method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || 'failed'), { code: data.error });
    return data;
  }

  root.addEventListener('click', async event => {
    const done = event.target.closest('[data-done]');
    const remove = event.target.closest('[data-remove]');
    if (!done && !remove) return;
    const button = done || remove;
    button.disabled = true;
    try {
      const title = state.reminders.find(r => String(r.id) === (done ? done.dataset.done : remove.dataset.remove))?.title || 'Check-in';
      const data = await call({ action: done ? 'done' : 'remove', id: Number(done ? done.dataset.done : remove.dataset.remove) });
      const moved = done && data.reminders.find(r => r.title === title);
      message = done ? (moved ? `Done. Next one is ${nice(moved.dueOn)}.` : 'Done, and cleared from your list.') : 'Removed.';
      state = data;
      render();
    } catch {
      message = 'That didn’t work. Please try again.';
      render();
    }
  });

  // The whole list as a calendar file. Repeats become calendar repeats, and each check-in keeps the same UID, so
  // importing again updates the entries instead of adding copies.
  $('ci-ics').addEventListener('click', () => {
    const pad = n => String(n).padStart(2, '0');
    const now = new Date();
    const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
    const icsText = text => String(text).replace(/\\/g, '\\\\').replace(/[,;]/g, m => `\\${m}`).replace(/\r?\n/g, '\\n');
    // Lines over 75 bytes must be folded (RFC 5545). Folding every 60 characters keeps lines under the limit even
    // with curly quotes and other multi-byte characters in titles and notes.
    const fold = line => line.length <= 60 ? line : line.match(/.{1,60}/gu).join('\r\n ');
    const repeat = months => !months ? null : months % 12 === 0 ? `RRULE:FREQ=YEARLY;INTERVAL=${months / 12}` : `RRULE:FREQ=MONTHLY;INTERVAL=${months}`;
    const events = state.reminders.map(r => {
      const start = r.dueOn.replaceAll('-', '');
      const next = new Date(`${r.dueOn}T12:00:00`);
      next.setDate(next.getDate() + 1);
      const end = `${next.getFullYear()}${pad(next.getMonth() + 1)}${pad(next.getDate())}`;
      return ['BEGIN:VEVENT', `UID:checkin-${r.id}@hobwell.co.uk`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`, `SUMMARY:${icsText(r.title)}`, r.notes ? `DESCRIPTION:${icsText(r.notes)}` : null, repeat(r.repeatMonths), 'END:VEVENT'].filter(Boolean).map(fold).join('\r\n');
    });
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//Hobwell//${kind === 'trade' ? 'Business' : 'Home'} check-ins//EN`, 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: kind === 'trade' ? 'hobwell-business-check-ins.ics' : 'hobwell-home-check-ins.ics' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message = 'Calendar file downloaded. Open it to add these to your calendar.';
    render();
  });

  $('ci-emails').addEventListener('click', async () => {
    const enabled = !state.emails;
    try {
      state = await call({ action: 'emails', enabled });
      message = enabled ? 'Email reminders are on.' : 'Email reminders are off. Your list stays saved.';
    } catch { message = 'That didn’t work. Please try again.'; }
    render();
  });

  $('ci-form').addEventListener('submit', async event => {
    event.preventDefault();
    $('ci-error').textContent = '';
    const title = $('ci-title').value.trim();
    if (title.length < 2) { $('ci-error').textContent = 'Say what to check.'; $('ci-title').focus(); return; }
    if (!$('ci-date').value) { $('ci-error').textContent = 'Pick a date.'; $('ci-date').focus(); return; }
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      state = await call({ action: 'add', kind, items: [{ title, dueOn: $('ci-date').value, repeatMonths: $('ci-repeat').value || null }] });
      message = `Added “${title}”.`;
      $('ci-title').value = '';
      render();
    } catch (error) {
      $('ci-error').textContent = error.code === 'too-many' ? 'Your list is full. Clear a few first.' : error.code === 'bad-date' ? 'Pick a date within the next five years.' : 'That didn’t save. Please try again.';
    }
    button.disabled = false;
  });

  call().then(data => { state = data; render(); }).catch(() => { $('ci-empty').hidden = false; });
})();
