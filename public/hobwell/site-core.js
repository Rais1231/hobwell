// The shared, non-visual parts every page needs, for the redesigned homepage (docs/design-rulebook/14-complete-setup.md).
// Copied unchanged from site-nav.js, except the cookie banner, which now uses the new design's tokens:
//   1. cookie consent and the Meta Pixel (ICO, PECR: X-076)  2. prefetching pages (web.dev)  3. ad-tag attribution.
// The old menu, page turns and "next page" band are design choices from the old site and are not carried over.
// Old-design pages get this file through site-nav.js, so there is one copy of each (one source of truth).

// "You are here" (rulebook chapter 34, HF-021): the header and footer link to the page you're on is marked
// aria-current="page", for screen readers and the visual state in site.css. Not the logo or the header button.
(() => {
  const mark = () => document.querySelectorAll('header a[href], footer a[href]').forEach(a => {
    if (a.classList.contains('logo') || a.classList.contains('btn')) return;
    const u = new URL(a.getAttribute('href'), location.href);
    if (u.origin === location.origin && !u.hash && u.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) a.setAttribute('aria-current', 'page');
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark); else mark();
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
    banner.className = 'consent';
    banner.setAttribute('aria-label', 'Cookie choice');
    // Accept and Reject look the same and sit side by side: refusing is as easy as agreeing (ICO, PECR).
    banner.innerHTML = `
      <p>Allow Meta ad cookies? They show which of our Facebook and Instagram ads work. Nothing is set unless you say yes. <a class="link" href="/privacy#cookies">Cookie details</a></p>
      <div class="consent-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-cookie-choice="yes">Accept</button>
        <button type="button" class="btn btn-secondary btn-sm" data-cookie-choice="no">Reject</button>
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
