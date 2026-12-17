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

  let pending = null;
  try {
    pending = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
  if (pending) {
    const arrive = () => {
      const target = targetFor(pending);
      if (!target) return;
      history.replaceState(null, '', `${location.pathname}${location.search}#${pending}`);
      setTimeout(() => glideTo(target), reduced.matches ? 0 : 250);
    };
    if (document.readyState === 'complete') arrive();
    else addEventListener('load', arrive, { once: true });
  }

  document.addEventListener('click', event => {
    const button = document.getElementById('menu-button');
    const menu = document.getElementById('mobile-menu');
    if (!button || !menu || button.getAttribute('aria-expanded') !== 'true') return;
    if (menu.contains(event.target) || button.contains(event.target)) return;
    button.click();
  });
})();
