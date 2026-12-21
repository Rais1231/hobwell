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
    if (url.origin !== location.origin || url.hash.length < 2) return;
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
  // Sections below the first screen fade up once, the first time they're seen, and never again,
  // so scrolling back up never makes the page shift. Ones already on screen are left alone.
  // Phones and tablets skip it: content fading in under your thumb mid-scroll feels like it's still loading.
  const setUpReveal = () => {
    if (reduced.matches || matchMedia('(max-width: 767px), (pointer: coarse)').matches || !('IntersectionObserver' in window)) return;
    const sections = [...document.querySelectorAll('main section')].filter(
      section => !section.matches('[data-reveal], [data-reveal] section, [data-static] section, section section, [hidden]') && !section.querySelector('h1'),
    );
    const below = sections.filter(section => section.getBoundingClientRect().top > innerHeight);
    if (!below.length) return;
    const observer = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        entry.target.classList.remove('hb-waiting');
      }),
      { rootMargin: '0px 0px -8% 0px' },
    );
    below.forEach(section => {
      section.classList.add('hb-reveal', 'hb-waiting');
      observer.observe(section);
    });
    // Jumping to a section (a link or search) shows everything on the way, rather than leaving gaps.
    addEventListener('hashchange', () => below.forEach(section => section.classList.remove('hb-waiting')), { once: true });
  };
  setUpReveal();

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

  const parts = group => ({ button: group.querySelector('button'), panel: group.querySelector('.nav-panel') });
  const close = group => { const { button, panel } = parts(group); button.setAttribute('aria-expanded', 'false'); panel.hidden = true; };
  const open = group => {
    groups.forEach(g => g !== group && close(g));
    const { button, panel } = parts(group);
    button.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
  };
  const isOpen = group => parts(group).button.getAttribute('aria-expanded') === 'true';

  groups.forEach(group => {
    const { button, panel } = parts(group);
    button.addEventListener('click', () => (isOpen(group) ? close(group) : open(group)));
    group.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => open(group), groups.some(isOpen) ? 0 : 90);
    });
    group.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'mouse') return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => close(group), 160);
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
