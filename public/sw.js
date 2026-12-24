// Hobwell's service worker: makes the site installable as an app and keeps it usable on a poor signal.
//
// What it keeps on the phone: the site's shared look and scripts (styles, icons, fonts, vendor scripts) and an
// offline page. What it never keeps: pages themselves, anything from /api, private links (/q/, /n/), badges and
// sign-in pages. So no one's jobs, customers or account details are ever stored by it, and pages are always fresh.

const VERSION = 'hobwell-v13'
const OFFLINE = '/hobwell/offline.html'
const PRECACHE = [
  OFFLINE,
  '/hobwell/site-nav.css',
  '/hobwell/site-nav.js',
  '/hobwell/vendor/hobwell.css',
  '/hobwell/vendor/fonts.css',
  '/hobwell/vendor/fonts/dm-sans-latin-opsz-normal.woff2',
  '/hobwell/vendor/fonts/manrope-latin-wght-normal.woff2',
  '/hobwell/vendor/lucide.min.js',
  '/hobwell/icons/icon-192.png',
  '/hobwell/favicon.svg',
]

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key))))
      // Navigation preload starts fetching a page while this worker is still waking up, so page changes don't
      // wait for it first.
      .then(() => self.registration.navigationPreload?.enable())
      .then(() => self.clients.claim()),
  )
})

// Shared files that are safe to serve from the phone and refresh in the background.
const isSharedAsset = url =>
  url.origin === self.location.origin &&
  (url.pathname.startsWith('/hobwell/vendor/') ||
    url.pathname.startsWith('/hobwell/icons/') ||
    url.pathname.startsWith('/hobwell/img/') ||
    url.pathname.startsWith('/_next/static/') ||
    /^\/hobwell\/[^/]+\.(css|js|svg|png)$/.test(url.pathname))

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  // Pages: always from the network. Only when there's no connection at all, show the offline page.
  if (request.mode === 'navigate') {
    event.respondWith(
      Promise.resolve(event.preloadResponse)
        .then(preloaded => preloaded || fetch(request))
        .catch(() => caches.match(OFFLINE)),
    )
    return
  }

  // Shared look and scripts: instant from the cache, refreshed in the background (stale-while-revalidate).
  if (isSharedAsset(url)) {
    event.respondWith(
      caches.open(VERSION).then(async cache => {
        const cached = await cache.match(request)
        const fresh = fetch(request)
          .then(response => {
            if (response.ok) cache.put(request, response.clone())
            return response
          })
          .catch(() => cached)
        return cached || fresh
      }),
    )
  }
  // Everything else (APIs, private links, badges, other sites) goes straight to the network, untouched.
})

// "New job" notifications (lib/push.ts). The message holds only the job type and postcode district.
self.addEventListener('push', event => {
  let message = {}
  try {
    message = event.data ? event.data.json() : {}
  } catch {}
  const title = typeof message.title === 'string' ? message.title.slice(0, 80) : 'Hobwell'
  const body = typeof message.body === 'string' ? message.body.slice(0, 160) : 'You have a new job on Hobwell.'
  // Only ever opens a page on this site.
  const url = typeof message.url === 'string' && message.url.startsWith('/') && !message.url.startsWith('//') ? message.url : '/trade#jobs'
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/hobwell/icons/icon-192.png',
      badge: '/hobwell/icons/icon-192.png',
      tag: typeof message.tag === 'string' ? message.tag : undefined,
      data: { url },
    }),
  )
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/trade#jobs', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => {
      const open = windows.find(w => new URL(w.url).pathname.startsWith('/trade'))
      if (open) return open.navigate(target).then(w => (w || open).focus())
      return self.clients.openWindow(target)
    }),
  )
})
