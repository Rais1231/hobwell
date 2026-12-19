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

  // Start loading a page when someone hovers or presses on its link, so it opens almost instantly.
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    const sameSitePages = [{ href_matches: '/*' }, { not: { href_matches: '/api/*' } }, { not: { selector_matches: '[download], [target="_blank"]' } }];
    rules.textContent = JSON.stringify({
      // Header and menu pages are fetched quietly as soon as the browser is idle.
      prefetch: [{ where: { and: [...sameSitePages, { selector_matches: 'header a' }] }, eagerness: 'eager' }],
      // Any link is fully prepared on hover or press, so it opens almost instantly.
      prerender: [{ where: { and: sameSitePages }, eagerness: 'moderate' }],
    });
    document.head.append(rules);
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
