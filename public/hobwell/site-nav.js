// Shared header behaviour: smooth scrolling to sections and closing the menu panel from outside.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const STORAGE_KEY = 'hobwell:scroll-to';

  const targetFor = id => {
    try { return id ? document.getElementById(decodeURIComponent(id)) : null; } catch { return null; }
  };

  function glideTo(element) {
    element.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
    if (!element.matches('a, button, input, select, textarea, [tabindex]')) element.setAttribute('tabindex', '-1');
    element.focus({ preventScroll: true });
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href*="#"]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const url = new URL(link.getAttribute('href'), location.href);
    // A # carrying data for the next page (#price=…&company=…), not a section to glide to, is left to the browser.
    if (url.origin !== location.origin || url.hash.length < 2 || url.hash.includes('=')) return;
    const id = url.hash.slice(1);

    if (url.pathname === location.pathname) {
      const target = targetFor(id);
      if (!target) return;
      event.preventDefault();
      history.pushState(null, '', url.hash);
      glideTo(target);
      return;
    }

    // Arrive at the top of the next page, then glide down, instead of the browser jumping on load.
    event.preventDefault();
    try { sessionStorage.setItem(STORAGE_KEY, id); } catch {}
    location.href = url.pathname + url.search;
  });

  // Signed-in state for the header and for pages that need it (window.hobwellSession resolves to the session or null).
  if (!window.hobwellSession) {
    window.hobwellSession = fetch('/api/auth/get-session', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(response => (response.ok ? response.json() : null))
      .then(data => (data && data.user ? data : null))
      .catch(() => null);
  }
  window.hobwellSession.then(current => {
    document.querySelectorAll('[data-account-link]').forEach(link => {
      if (current) {
        let trade = false;
        try { trade = sessionStorage.getItem('hobwell:kind') === 'trade'; } catch {}
        link.textContent = trade ? 'Your dashboard' : 'Your account';
        link.href = trade ? '/trade' : '/account';
      }
      if (new URL(link.href, location.href).pathname === location.pathname) {
        link.setAttribute('aria-current', 'page');
        link.classList.add('text-[#244B3D]', 'underline', 'decoration-[#929E73]', 'underline-offset-8');
      }
    });
    if (current) addSignOutToMenu();
  });

  // Signed in: "Sign out" sits in the menu right under the account link, on every page.
  function addSignOutToMenu() {
    const menu = document.getElementById('mobile-menu');
    if (!menu || menu.querySelector('[data-sign-out]')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.signOut = '';
    button.className = 'block w-full text-left';
    button.textContent = 'Sign out';
    const account = menu.querySelector('[data-account-link]');
    if (account) account.after(button);
    else menu.append(button);
    button.style.setProperty('--i', String([...menu.children].indexOf(button)));
    button.addEventListener('click', async () => {
      button.disabled = true;
      button.textContent = 'Signing out…';
      try { await fetch('/api/auth/sign-out', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch {}
      try { sessionStorage.removeItem('hobwell:kind'); } catch {}
      location.replace('/');
    });
  }

  function arriveAtSection() {
    let pending = null;
    try {
      pending = sessionStorage.getItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
    if (!pending) return;
    const arrive = () => {
      const target = targetFor(pending);
      if (!target) return;
      history.replaceState(null, '', `${location.pathname}${location.search}#${pending}`);
      setTimeout(() => glideTo(target), reduced.matches ? 0 : 320);
    };
    if (document.readyState === 'complete') arrive();
    else addEventListener('load', arrive, { once: true });
  }
  // A page loaded ahead of time must wait until it's actually shown before reading where to scroll.
  if (document.prerendering) document.addEventListener('prerenderingchange', arriveAtSection, { once: true });
  else arriveAtSection();

  // The menu: fades and slides in from the button with its links following one by one, and fades out on close.
  // This replaces each page's simple show/hide so every page animates the same way.
  function setUpMenu() {
    const original = document.getElementById('menu-button');
    const menu = document.getElementById('mobile-menu');
    if (!original || !menu) return;
    const button = original.cloneNode(true);
    original.replaceWith(button);

    const openIcon = document.createElement('span');
    openIcon.className = 'menu-icon menu-icon-open';
    openIcon.setAttribute('aria-hidden', 'true');
    while (button.firstChild) openIcon.append(button.firstChild);
    const closeIcon = document.createElement('span');
    closeIcon.className = 'menu-icon menu-icon-close';
    closeIcon.setAttribute('aria-hidden', 'true');
    closeIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    button.classList.add('menu-toggle');
    button.append(openIcon, closeIcon);
    [...menu.children].forEach((item, index) => item.style.setProperty('--i', String(index)));

    let closing = 0;
    const isOpen = () => button.getAttribute('aria-expanded') === 'true';
    const open = () => {
      clearTimeout(closing);
      menu.classList.remove('hidden', 'menu-closing');
      void menu.offsetWidth;
      menu.classList.add('menu-open');
      button.setAttribute('aria-expanded', 'true');
      button.setAttribute('aria-label', 'Close menu');
    };
    const close = returnFocus => {
      if (!isOpen()) return;
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', 'Open menu');
      menu.classList.remove('menu-open');
      menu.classList.add('menu-closing');
      closing = setTimeout(() => {
        menu.classList.add('hidden');
        menu.classList.remove('menu-closing');
      }, reduced.matches ? 0 : 180);
      if (returnFocus) button.focus();
    };

    button.addEventListener('click', () => (isOpen() ? close() : open()));
    menu.addEventListener('click', event => { if (event.target.closest('a, button')) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && isOpen()) close(true); });
    document.addEventListener('click', event => {
      if (!isOpen() || menu.contains(event.target) || button.contains(event.target)) return;
      close();
    });
  }
  setUpMenu();

  // A slim progress line the moment someone clicks to another page, so the click always feels answered.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search) || url.pathname.startsWith('/api/')) return;
    if (document.getElementById('nav-progress')) return;
    const bar = document.createElement('div');
    bar.id = 'nav-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.append(bar);
  });
  // Coming back with the browser's back button can restore the old page, progress line and all.
  addEventListener('pageshow', event => { if (event.persisted) document.getElementById('nav-progress')?.remove(); });

  // Installable app: the service worker (/sw.js) keeps the site's look on the phone and shows an offline page.
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
})();

// Meta Pixel, only with consent. UK rules (PECR and UK GDPR) need a clear yes before advertising cookies are set, so:
//   - nothing loads from Meta until the visitor presses Accept, and Reject is just as easy (and deletes Meta's cookies)
//   - a browser's Global Privacy Control signal counts as no
//   - it only runs on hobwell.co.uk, on public marketing pages with no query string beyond ad tags. Private pages
//     (quote links, sign-offs, accounts, briefs) carry access in their address, and the pixel sends the address to Meta.
//   - without META_PIXEL_ID set (see /api/public-config), there's no banner and no pixel at all
// Pages report a finished sign-up with window.hobwellConversion('CompleteRegistration'). It's held for this visit and
// sent once the pixel is running, so a redirect straight after sign-up can't lose it.
(() => {
  const CHOICE_KEY = 'hobwell:marketing-cookies';
  const PENDING_KEY = 'hobwell:pending-conversions';
  const ID_KEY = 'hobwell:pixel-id';
  const PUBLIC_PAGES = /^\/(?:|join|business|no-lead-fees|sign-up|sign-in|trade$|tools|guides|jobs-waiting|about|experiences|open|quote-check|plumbers|electricians|heating-engineers|handymen|gardeners|accountants|web-developers|high-wycombe|marlow|beaconsfield|amersham|maidenhead|reading|slough|oxford|aylesbury)(?:\/|$)/;

  const read = (store, key) => { try { return store.getItem(key); } catch { return null; } };
  const write = (store, key, value) => { try { value === null ? store.removeItem(key) : store.setItem(key, value); } catch {} };
  const testing = read(localStorage, 'hobwell:pixel-test') === '1';
  const liveSite = /(^|\.)hobwell\.co\.uk$/.test(location.hostname) || testing;
  const adTagsOnly = [...new URLSearchParams(location.search).keys()].every(key => /^(utm_[a-z]+|fbclid|gclid)$/.test(key));
  const allowedPage = liveSite && PUBLIC_PAGES.test(location.pathname) && adTagsOnly;
  const choice = () => read(localStorage, CHOICE_KEY) || (navigator.globalPrivacyControl ? 'no' : null);

  let pixelId = null;
  let loaded = false;

  const pending = () => { try { return JSON.parse(read(sessionStorage, PENDING_KEY) || '[]'); } catch { return []; } };
  const savePending = list => write(sessionStorage, PENDING_KEY, list.length ? JSON.stringify(list.slice(-5)) : null);

  function flush() {
    if (!loaded) return;
    for (const event of pending()) window.fbq('track', event.name, event.data || {}, { eventID: event.id });
    savePending([]);
  }

  function loadPixel() {
    if (loaded || !pixelId || !allowedPage || choice() !== 'yes') return;
    loaded = true;
    // Meta's standard loader.
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');
    flush();
  }

  /** `defer: true` when the page is about to navigate, so the next page sends it rather than a request cut short. */
  // `id` lets the page send the same event ID to the server (Conversions API), so Meta counts the two copies once.
  window.hobwellConversion = (name, data, options = {}) => {
    if (choice() === 'no') return;
    const id = options.id || `${name}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    savePending([...pending(), { name, data, id }]);
    if (!options.defer) flush();
  };

  function deleteMetaCookies() {
    const domain = location.hostname.replace(/^www\./, '');
    for (const name of ['_fbp', '_fbc']) {
      document.cookie = `${name}=; Max-Age=0; path=/`;
      document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`;
    }
  }

  // The server can't read localStorage, so the choice is mirrored into a first-party cookie for the Conversions API
  // (lib/meta-capi.ts), which sends nothing without it.
  function mirrorConsent(value) {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = value === 'yes' ? `hobwell_ads=1; Max-Age=31536000; path=/; SameSite=Lax${secure}` : 'hobwell_ads=; Max-Age=0; path=/';
  }
  if (read(localStorage, CHOICE_KEY) === 'yes' && !/(^|;\s*)hobwell_ads=1/.test(document.cookie)) mirrorConsent('yes');

  function decide(value) {
    write(localStorage, CHOICE_KEY, value);
    mirrorConsent(value);
    document.getElementById('cookie-banner')?.remove();
    if (value === 'yes') loadPixel();
    else { savePending([]); deleteMetaCookies(); if (loaded) location.reload(); }
  }

  function showBanner() {
    if (document.getElementById('cookie-banner')) return;
    const banner = document.createElement('section');
    banner.id = 'cookie-banner';
    banner.setAttribute('aria-label', 'Cookie choice');
    banner.style.cssText = 'position:fixed;z-index:70;left:16px;right:16px;bottom:16px;max-width:560px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:16px 18px;border:1px solid #DDE2D5;border-radius:16px;background:#FFFFFF;color:#263E34;box-shadow:0 12px 32px -12px rgba(38,62,52,0.35);font:inherit;font-size:14px;line-height:1.5;';
    const button = 'flex:1 1 0;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid #244B3D;background:#244B3D;color:#FFFFFF;font:inherit;font-size:14px;cursor:pointer;';
    banner.innerHTML = `
      <p style="flex:1 1 260px;margin:0;">Can we use Meta’s advertising cookies? They show us which of our Facebook and Instagram ads bring people to Hobwell. Nothing is set unless you say yes. <a href="/privacy#cookies" style="color:#244B3D;text-decoration:underline;text-decoration-color:#929E73;text-underline-offset:4px;">Privacy</a></p>
      <div style="display:flex;gap:8px;flex:1 1 200px;">
        <button type="button" data-cookie-choice="yes" style="${button}">Accept</button>
        <button type="button" data-cookie-choice="no" style="${button}">Reject</button>
      </div>`;
    banner.addEventListener('click', event => {
      const picked = event.target.closest('[data-cookie-choice]');
      if (picked) decide(picked.dataset.cookieChoice);
    });
    document.body.appendChild(banner);
  }

  async function configuredPixel() {
    const cached = read(sessionStorage, ID_KEY);
    if (cached !== null) return cached || null;
    const id = await fetch('/api/public-config', { credentials: 'omit' }).then(r => (r.ok ? r.json() : {})).then(d => d.metaPixelId || null).catch(() => null);
    write(sessionStorage, ID_KEY, id || '');
    return id;
  }

  // The privacy page's "Cookie settings" button reopens the choice.
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-cookie-settings]')) return;
    event.preventDefault();
    configuredPixel().then(id => {
      if (!id) { alert('Hobwell doesn’t use any advertising cookies at the moment.'); return; }
      pixelId = id;
      write(localStorage, CHOICE_KEY, null);
      mirrorConsent('no');
      showBanner();
    });
  });

  if (!allowedPage) return;
  configuredPixel().then(id => {
    pixelId = id;
    if (!pixelId) return;
    const current = choice();
    if (current === 'yes') loadPixel();
    else if (current !== 'no') showBanner();
  });
})();

// The header menu: four homeowner sections, each opening a small panel. Click, tap or keyboard opens a panel; on a
// mouse it also opens on hover (touch taps report a different pointer type, so they never hover-open). One panel at a time; Escape, a click elsewhere or tabbing away closes it. The section
// holding the current page is marked, so you always know where you are.
(() => {
  const groups = [...document.querySelectorAll('[data-nav-group]')];
  if (!groups.length) return;
  const here = location.pathname.replace(/\/$/, '') || '/';
  let hoverTimer = 0;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const timers = new WeakMap();
  const header = document.querySelector('header');
  // The header's bottom line steps aside while a menu strip is open, so the two read as one surface.
  const syncHeader = () => header?.classList.toggle('nav-is-open', groups.some(g => !parts(g).panel.hidden));
  const parts = group => ({ button: group.querySelector('button'), panel: group.querySelector('.nav-panel') });
  // A closing panel fades out briefly before it's hidden. Moving to the next menu swaps it straight away instead.
  const hide = (panel, instant) => {
    clearTimeout(timers.get(panel));
    if (panel.hidden) return;
    if (instant || reducedMotion.matches) { panel.classList.remove('nav-closing'); panel.hidden = true; syncHeader(); return; }
    panel.classList.add('nav-closing');
    timers.set(panel, setTimeout(() => { panel.hidden = true; panel.classList.remove('nav-closing'); syncHeader(); }, 180));
  };
  const close = (group, instant) => { const { button, panel } = parts(group); button.setAttribute('aria-expanded', 'false'); hide(panel, instant); };
  const open = group => {
    const { panel: current } = parts(group);
    // Moving around inside the menu that's already open: leave it be, so its animation never restarts.
    if (isOpen(group) && !current.hidden && !current.classList.contains('nav-closing')) { clearTimeout(timers.get(current)); return; }
    // Already reading one menu and moving to the next: the strip stays and only the links change.
    const switching = groups.some(g => g !== group && isOpen(g) && !parts(g).panel.classList.contains('nav-closing'));
    groups.forEach(g => g !== group && close(g, true));
    const { button, panel } = parts(group);
    clearTimeout(timers.get(panel));
    panel.classList.remove('nav-closing');
    panel.classList.toggle('nav-switch', switching);
    button.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
    alignRow(panel);
    syncHeader();
  };
  // The row of links starts exactly under the first menu name's text, whatever the screen width or page zoom.
  const firstName = groups[0]?.querySelector('button');
  const alignRow = panel => {
    if (!firstName) return;
    const strip = panel.getBoundingClientRect();
    if (!strip.width) return;
    const scale = panel.offsetWidth / strip.width;
    const start = firstName.getBoundingClientRect().left + parseFloat(getComputedStyle(firstName).paddingLeft) / scale;
    panel.style.setProperty('--nav-links-start', `${Math.max(0, Math.round((start - strip.left) * scale))}px`);
  };
  const isOpen = group => parts(group).button.getAttribute('aria-expanded') === 'true';

  groups.forEach(group => {
    const { button, panel } = parts(group);
    button.addEventListener('click', () => (isOpen(group) ? close(group) : open(group)));
    // A short pause before the first menu opens, so skimming the mouse across the header doesn't flash menus open.
    group.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => open(group), groups.some(isOpen) ? 0 : 150);
    });
    group.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => close(group), 220);
    });
    group.addEventListener('focusout', event => { if (!group.contains(event.relatedTarget)) close(group); });
    panel.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const links = [...panel.querySelectorAll('a')];
      const i = links.indexOf(document.activeElement);
      event.preventDefault();
      links[(i + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
    });
    button.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      open(group);
      panel.querySelector('a')?.focus();
    });

    const current = [...panel.querySelectorAll('a')].find(a => {
      const url = new URL(a.href, location.href);
      return !url.hash && (url.pathname.replace(/\/$/, '') || '/') === here;
    });
    if (current) { current.setAttribute('aria-current', 'page'); button.dataset.current = ''; }
  });

  document.querySelectorAll('#mobile-menu a:not([data-account-link])').forEach(a => {
    const url = new URL(a.href, location.href);
    if (url.hash || (url.pathname.replace(/\/$/, '') || '/') !== here) return;
    a.setAttribute('aria-current', 'page');
    a.classList.add('text-[#263E34]', 'underline', 'decoration-[#929E73]', 'underline-offset-8');
  });

  const trade = document.querySelector('header .nav-trade');
  if (trade && /^\/(business|join|no-lead-fees|trade)(\/|$)/.test(location.pathname)) trade.setAttribute('aria-current', 'page');

  document.addEventListener('click', event => { if (!event.target.closest('[data-nav-group]')) groups.forEach(close); });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const openGroup = groups.find(isOpen);
    if (!openGroup) return;
    close(openGroup);
    parts(openGroup).button.focus();
  });
})();

// The header menu panels: a light list where each link gets a small outline icon. The links themselves (their order,
// text and addresses) come from the page as written, so nothing changes for keyboards or screen readers.
(() => {
  const panels = [...document.querySelectorAll('header [data-nav-group] .nav-panel')];
  if (!panels.length) return;

  const svg = paths => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
  const ICONS = {
    account: '<circle cx="12" cy="8" r="4.5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    emergency: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    year: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    costs: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>',
    health: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    brief: '<path d="M12.5 22H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v9.5"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M13.38 15.63a1 1 0 1 0-3-3l-5.02 5.01a2 2 0 0 0-.5.85l-.84 2.87a.5.5 0 0 0 .62.62l2.87-.84a2 2 0 0 0 .85-.5z"/>',
    experiences: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8"/><path d="M8 13h5"/>',
    companies: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    fair: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    prices: '<path d="M18 7c0-5.33-8-5.33-8 0"/><path d="M10 7v14"/><path d="M6 21h12"/><path d="M6 13h10"/>',
    check: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="m8 11 2 2 4-4"/>',
    contract: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
    regs: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 2 20 7H4z"/>',
    guides: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    tools: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    how: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    about: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    link: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  };
  // Matched on the link's address, so a renamed link keeps its icon and an unknown one gets a plain arrow.
  const ICON_FOR = [
    [/^\/account/, 'account'], [/tool-home-card/, 'emergency'], [/tool-year/, 'year'], [/tool-costs/, 'costs'], [/tool-health/, 'health'],
    [/^\/brief/, 'brief'], [/^\/experiences/, 'experiences'], [/^\/check\/companies/, 'companies'], [/^\/help/, 'help'],
    [/tool-quote/, 'fair'], [/^\/cost/, 'prices'], [/^\/check(\/|$|\?)/, 'check'], [/quote-analyser/, 'contract'], [/building-regs/, 'regs'],
    [/^\/guides/, 'guides'], [/^\/tools\/?$/, 'tools'], [/how-it-works/, 'how'], [/^\/about/, 'about'],
  ];

  panels.forEach(panel => {
    const links = [...panel.children].filter(el => el.tagName === 'A');
    if (!links.length || panel.classList.contains('nav-rich')) return;
    const list = document.createElement('div');
    list.className = 'nav-links';
    links.forEach(a => {
      const path = (() => { try { const u = new URL(a.href, location.href); return u.pathname + u.hash; } catch { return ''; } })();
      const key = (ICON_FOR.find(([pattern]) => pattern.test(path)) || [, 'link'])[1];
      const text = document.createElement('span');
      text.className = 'nav-text';
      while (a.firstChild) text.append(a.firstChild);
      const icon = document.createElement('span');
      icon.className = 'nav-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = svg(ICONS[key]);
      a.classList.add('nav-item');
      a.append(icon, text);
      list.append(a);
    });
    panel.append(list);

    panel.classList.add('nav-rich');
  });

})();

// Pages open instantly: the browser fetches a page in the background before it's clicked, so it's ready on arrival.
// Prefetch only, never prerender: a prerendered page runs its scripts, which would count analytics and Meta Pixel
// page views for pages nobody opened. Links are fetched on hover (including those in the header menu panels).
// Private links (/q/, /n/, /r/ and friends), the API and the quote check are never fetched ahead. Company pages load
// live Companies House data, so they're fetched only once a link is actually pressed. This is the site's only
// speculation rules block.
(() => {
  if (!HTMLScriptElement.supports?.('speculationrules')) return;
  const neverAhead = ['/api/*', '/q/*', '/n/*', '/r/*', '/i/*', '/p/*', '/a/*', '/lock/*', '/pass/*', '/sign/*', '/slot/*', '/receipt/*', '/share/*', '/quote-check*', '/embed/*', '/mcp*'];
  const skipLinks = '[download], [target="_blank"], [rel~="nofollow"], [data-no-prefetch]';
  const safePages = [{ href_matches: '/*' }, { not: { href_matches: [...neverAhead, '/check/*'] } }, { not: { selector_matches: skipLinks } }];
  const rules = {
    prefetch: [
      { where: { and: safePages }, eagerness: 'moderate' },
      { where: { and: [{ href_matches: '/check/*' }, { not: { selector_matches: skipLinks } }] }, eagerness: 'conservative' },
    ],
  };
  const script = document.createElement('script');
  script.type = 'speculationrules';
  script.textContent = JSON.stringify(rules);
  document.head.append(script);
})();

// Which ad or tagged link started this visit, so a trade sign-up can be credited to it (lib/signup-source.ts).
// Only the ad tags from the address are kept, in this tab only: they're gone when it closes. The first ones win, so
// browsing on from the landing page doesn't lose them.
(() => {
  const KEY = 'hobwell:source';
  const params = new URLSearchParams(location.search);
  // Meta and Google fill these with campaign, ad set and ad names (e.g. utm_campaign={{campaign.name}}), which can be
  // long and contain dashes or brackets; the server tidies them (lib/signup-source.ts).
  const pick = name => (params.get(name) || '').trim().slice(0, 100);
  const tags = { source: pick('utm_source'), medium: pick('utm_medium'), campaign: pick('utm_campaign'), term: pick('utm_term'), content: pick('utm_content') };
  if (!tags.source && params.has('fbclid')) tags.source = 'facebook';
  if (!tags.source && params.has('gclid')) tags.source = 'google';
  try {
    if (tags.source && !sessionStorage.getItem(KEY)) sessionStorage.setItem(KEY, JSON.stringify({ ...tags, landing: location.pathname.slice(0, 80) }));
  } catch {}
  window.hobwellSource = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; } };
})();

// "Next page": every page ends by turning to the natural next one, like the foot of a brochure page, so the site
// reads as one continuous publication. One map covers static and server-built pages; utility pages (sign-in,
// account, admin, the brief form) aren't listed and get no band. The homepage isn't listed either: its "Next steps
// when you're hiring" section already turns to every next page. Placed at the end of <main> so it lines up with
// the page's own column.
(() => {
  const TRADES = 'plumbers|heating-engineers|electricians|handymen|gardeners';
  const TOWNS = 'high-wycombe|marlow|beaconsfield|amersham|aylesbury|maidenhead|slough|reading|oxford';
  const next = [
    [/^\/cost\/?$/, '/check', 'Before you pay, check the company', 'Its Companies House status, filing record and any warning signs, in seconds.'],
    [/^\/cost\/.+/, '/check', 'Before you pay, check the company', 'Its Companies House status, filing record and any warning signs, in seconds.'],
    [/^\/quote-check/, '/check', 'Check the company too', 'A fair price is half of it. See who you’d be paying.'],
    [/^\/quote-compare/, '/brief', 'Get checked quotes to compare', 'Up to three quotes from local trades whose ID and insurance are checked.'],
    [/^\/pay\//, '/quote-check', 'Is the price fair too?', 'See your quote against typical UK prices for the job.'],
    [/^\/survey-check/, '/check', 'Check who you hire for it', 'Before anyone starts on the new house, see who you’d be paying.'],
    [/^\/check(\/.*)?$/, '/guides', 'Guides for the jobs around your home', 'Plain-English costs and checklists for the days before you hire.'],
    [/^\/guides\/?$/, '/tools', 'Free tools for every step', 'Quote checks, Building Regulations, grants and more, in one place.'],
    [/^\/guides\/.+/, '/cost', 'What common jobs cost', 'Typical UK prices for the jobs people ask about most.'],
    [/^\/new\/?$/, '/tools', 'Every free tool, in one place', 'Quote checks, Building Regulations, grants and more, all free.'],
    [/^\/tools\/?$/, '/experiences', 'Real records, not star ratings', 'How work actually went: quotes kept, problems put right.'],
    [/^\/experiences/, '/about', 'Why records beat ratings', 'Who we are, and the idea Hobwell is built on.'],
    [/^\/how-we-check/, '/rules', 'The rules every business keeps', 'How businesses are checked, matched and held to account.'],
    [/^\/(contractor-check-extension|quote-links-extension)/, '/business', 'For trades & professionals', 'Clear local job briefs, and checks you can show customers.'],
    [/^\/about/, '/open', 'How Hobwell works, in the open', 'Exactly how jobs are matched, checked and paid for.'],
    [/^\/(open|rules)/, '/business', 'For tradespeople', 'Clear local job briefs, a fixed fee only when you’re chosen.'],
    [/^\/subcontractors/, '/check', 'Check a subcontractor you already use', 'Its Companies House record, filings and any warning signs, in seconds.'],
    [/^\/business/, '/jobs-waiting', 'Jobs waiting near you', 'Homeowners looking for a professional right now.'],
    [/^\/(help|contact|doorstep)/, '/guides', 'Guides for the jobs around your home', 'Plain-English costs and checklists for the days before you hire.'],
    [new RegExp(`^/(${TRADES})/.+`), '/check', 'Before you hire, check the company', 'Its Companies House status, filing record and any warning signs, in seconds.'],
    [new RegExp(`^/(${TRADES})/?$`), '/cost', 'What common jobs cost', 'Typical UK prices, so you know a fair quote when you see one.'],
    [new RegExp(`^/(${TOWNS})/?$`), '/cost', 'What common jobs cost', 'Typical UK prices, so you know a fair quote when you see one.'],
  ];
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const hit = next.find(([re]) => re.test(path));
  const main = document.querySelector('main');
  if (!hit || !main || main.querySelector('.hb-next')) return;
  const [, href, title, line] = hit;
  if (href === path) return;
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Next page');
  nav.className = 'hb-next';
  const link = document.createElement('a');
  link.href = href;
  link.className = 'hb-next-link';
  link.innerHTML = '<span class="hb-next-text"><span class="hb-next-label"><span aria-hidden="true"></span>Next page</span><span class="hb-next-title"></span><span class="hb-next-line"></span></span><span class="hb-next-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
  link.querySelector('.hb-next-title').textContent = title;
  link.querySelector('.hb-next-line').textContent = line;
  nav.append(link);
  // The homepage's <main> holds full-width sections, each with its own column; other pages' <main> is the column.
  if (main.classList.contains('max-w-7xl')) main.append(nav);
  else {
    const col = document.createElement('div');
    col.className = 'mx-auto max-w-7xl px-5 sm:px-8 lg:px-12';
    col.append(nav);
    main.append(col);
  }
  // The same next page as a folded corner at the top right, just under the header, like the corner of a brochure
  // page you'd lift to turn it. It scrolls away with the page, so it never covers what you're reading.
  const header = document.querySelector('body > header');
  if (header && !document.querySelector('.hb-corner')) {
    const holder = document.createElement('div');
    holder.className = 'hb-corner-holder';
    const corner = document.createElement('a');
    corner.href = href;
    corner.className = 'hb-corner';
    corner.setAttribute('aria-label', `Next page: ${title}`);
    corner.innerHTML = '<span class="hb-corner-tip" aria-hidden="true"><span class="hb-corner-kicker">Next</span><span class="hb-corner-title"></span></span><span class="hb-corner-fold" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
    corner.querySelector('.hb-corner-title').textContent = title;
    holder.append(corner);
    header.after(holder);
  }
})();

// The back corner: the top left folded the other way, turning back to the previous page in the same order as
// "Next page". Following it marks the turn as going back, so the page slides in from the left (see each page's head).
(() => {
  const TRADES = 'plumbers|heating-engineers|electricians|handymen|gardeners';
  const TOWNS = 'high-wycombe|marlow|beaconsfield|amersham|aylesbury|maidenhead|slough|reading|oxford';
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const trade = path.match(new RegExp(`^/(${TRADES})/.+`));
  const prev = [
    [/^\/cost\/?$/, '/', 'Home'],
    [/^\/cost\/.+/, '/cost', 'What common jobs cost'],
    [/^\/quote-check/, '/cost', 'What common jobs cost'],
    [/^\/check(\/.*)?$/, '/cost', 'What common jobs cost'],
    [/^\/guides\/?$/, '/check', 'Check a company'],
    [/^\/guides\/.+/, '/guides', 'Guides'],
    [/^\/tools\/?$/, '/guides', 'Guides'],
    [/^\/experiences/, '/tools', 'Free tools'],
    [/^\/about/, '/experiences', 'Real records'],
    [/^\/open/, '/about', 'About Hobwell'],
    [/^\/rules/, '/about', 'About Hobwell'],
    [/^\/business/, '/open', 'How Hobwell works'],
    [/^\/jobs-waiting/, '/business', 'For tradespeople'],
    [/^\/subcontractors/, '/business', 'For tradespeople'],
    [/^\/(contractor-check-extension|quote-links-extension)/, '/business', 'For trades & professionals'],
    [/^\/(help|contact|doorstep)/, '/', 'Home'],
    [new RegExp(`^/(${TRADES})/?$`), '/', 'Home'],
    [new RegExp(`^/(${TOWNS})/?$`), '/', 'Home'],
  ];
  let hit = prev.find(([re]) => re.test(path));
  if (trade) hit = [null, `/${trade[1]}`, trade[1].charAt(0).toUpperCase() + trade[1].slice(1).replace(/-/g, ' ')];
  const header = document.querySelector('body > header');
  if (!hit || !header || document.querySelector('.hb-corner-back')) return;
  const [, href, title] = hit;
  let holder = document.querySelector('.hb-corner-holder');
  if (!holder) { holder = document.createElement('div'); holder.className = 'hb-corner-holder'; header.after(holder); }
  const corner = document.createElement('a');
  corner.href = href;
  corner.className = 'hb-corner hb-corner-back';
  corner.setAttribute('aria-label', `Previous page: ${title}`);
  corner.innerHTML = '<span class="hb-corner-fold" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span><span class="hb-corner-tip" aria-hidden="true"><span class="hb-corner-kicker">Back</span><span class="hb-corner-title"></span></span>';
  corner.querySelector('.hb-corner-title').textContent = title;
  corner.addEventListener('click', () => { try { sessionStorage.setItem('hb-turn', 'back'); } catch {} });
  holder.prepend(corner);
})();
