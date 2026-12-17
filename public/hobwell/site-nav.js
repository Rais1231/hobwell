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
        link.textContent = 'Your account';
        link.href = '/account';
      }
      if (new URL(link.href, location.href).pathname === location.pathname) {
        link.setAttribute('aria-current', 'page');
        link.classList.add('text-[#244B3D]', 'underline', 'decoration-[#929E73]', 'underline-offset-8');
      }
    });
  });

  // Start loading a page when someone hovers or presses on its link, so it opens almost instantly.
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({
      prerender: [{
        where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/api/*' } }, { not: { selector_matches: '[download], [target="_blank"]' } }] },
        eagerness: 'moderate',
      }],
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

  document.addEventListener('click', event => {
    const button = document.getElementById('menu-button');
    const menu = document.getElementById('mobile-menu');
    if (!button || !menu || button.getAttribute('aria-expanded') !== 'true') return;
    if (menu.contains(event.target) || button.contains(event.target)) return;
    button.click();
  });
})();
