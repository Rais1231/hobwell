// Company suggestions for any search box with data-suggest-go (Baymard: suggest after 2 characters, highlight the
// predicted part, keyboard arrows, Escape; WCAG combobox pattern; choose on release so a slip can be cancelled).
// Picking a company opens its check page. Phone numbers and company numbers go straight to the check.
(() => {
  const titleCase = s => s.toLowerCase().replace(/\b([a-z])/g, c => c.toUpperCase());
  const looksLikePhone = q => /^(?:\+44|0044|0)[\d\s()-]{9,16}$/.test(q) && q.replace(/\D/g, '').length >= 10;
  const companyNumber = q => { const s = q.toUpperCase().replace(/\s+/g, ''); return /^\d{6,8}$/.test(s) ? s.padStart(8, '0') : /^[A-Z]{2}\d{6}$/.test(s) ? s : null; };
  const track = (name, data) => { try { window.va && window.va('event', data ? { name, data } : { name }); } catch {} };

  document.querySelectorAll('[data-suggest-go]').forEach(input => {
    const list = document.getElementById(input.getAttribute('aria-controls'));
    const status = document.getElementById(input.dataset.suggestStatus);
    let items = [], active = -1, timer, controller;
    const go = item => {
      track('Check started', { via: item.kind || 'suggestion' });
      location.href = item.kind === 'phone' ? '/check?q=' + encodeURIComponent(item.query) : item.kind === 'sole' ? '#not-a-company' : '/check/' + encodeURIComponent(item.number);
    };
    const render = () => {
      list.replaceChildren(...items.map((item, i) => {
        const li = document.createElement('li');
        li.id = list.id + '-' + i;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(i === active));
        const name = document.createElement('span');
        name.className = 'opt-name';
        const meta = document.createElement('span');
        meta.className = 'opt-meta';
        if (item.kind) {
          const b = document.createElement('strong');
          b.textContent = item.title;
          name.append(b);
          meta.textContent = item.meta;
        } else {
          const typed = input.value.trim();
          const bold = document.createElement('strong');
          if (item.name.toLowerCase().startsWith(typed.toLowerCase()) && typed) { name.append(item.name.slice(0, typed.length)); bold.textContent = item.name.slice(typed.length); }
          else bold.textContent = item.name;
          name.append(bold);
          meta.textContent = [item.status, item.since && 'since ' + item.since, item.place].filter(Boolean).join(' · ');
        }
        li.append(name, meta);
        li.addEventListener('mousedown', e => e.preventDefault());
        li.addEventListener('click', () => go(item));
        return li;
      }));
      list.hidden = !items.length;
      input.setAttribute('aria-expanded', String(items.length > 0));
      if (active >= 0) input.setAttribute('aria-activedescendant', list.id + '-' + active); else input.removeAttribute('aria-activedescendant');
    };
    const close = () => { items = []; active = -1; render(); };
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (looksLikePhone(q)) { items = [{ kind: 'phone', query: q, title: 'Check phone number ' + q, meta: 'Who the number belongs to, and what kind of number it is' }]; active = -1; return render(); }
      const number = companyNumber(q);
      if (number) { items = [{ kind: 'number', number, title: 'Check company number ' + number, meta: 'Opens the company’s check' }]; active = -1; return render(); }
      if (q.length < 2 || /^[\d\s+()-]+$/.test(q)) return close();
      timer = setTimeout(async () => {
        controller?.abort();
        controller = new AbortController();
        try {
          const res = await fetch('/api/check/suggest?q=' + encodeURIComponent(q), { signal: controller.signal });
          const data = await res.json();
          items = (data.items || []).slice(0, matchMedia('(max-width: 639px)').matches ? 4 : 7).map(i => ({ ...i, name: titleCase(i.name) }));
          if (items.length) items.push({ kind: 'sole', title: 'Not here? Sole traders aren’t on the register', meta: 'See the other checks below' });
          active = -1;
          render();
          if (status) status.textContent = items.length ? (items.length - 1) + ' matching companies. Use the up and down arrows to choose.' : 'No matching companies on the register.';
        } catch {}
      }, 200);
    });
    input.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229 || list.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; render(); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); go(items[active]); }
      else if (e.key === 'Escape') close();
    });
    input.addEventListener('blur', () => setTimeout(close, 150));
  });
})();
