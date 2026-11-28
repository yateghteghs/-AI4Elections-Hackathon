/*
 * AIVD service worker: makes the voter app work offline after the first visit.
 * Answers are computed in the browser from the Act and guidance files, so once those
 * are cached, AIVD can answer with no connection at all.
 *
 *  - App files: served from the cache, refreshed in the background (stale-while-revalidate).
 *  - config.js: network first (it can change on redeploy), cache as fallback.
 *  - Supabase, the speech service, /api and the Review Desk: never cached.
 * The cache name includes the build id, so each deploy replaces the old cache.
 */
'use strict';
const BUILD = '__BUILD__';
const CACHE = 'aivd-' + BUILD;
const SHELL = [
  './', 'index.html', 'engine.js', 'config.js', 'manifest.webmanifest',
  'data/provisions.js', 'data/rules.js', 'data/guidelines.js', 'data/languages.js',
  'privacy.html', 'terms.html', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('aivd-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                 // Supabase, speech service: network only
  if (url.pathname.startsWith('/api/') || /\/admin(\.html)?$/.test(url.pathname)) return;

  if (url.pathname.endsWith('/config.js')) {                          // network first
    event.respondWith(
      fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Pages: try the network briefly so new deploys show up, fall back to the cached copy.
  const isPage = req.mode === 'navigate';
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(req, { ignoreSearch: isPage }).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) cache.put(isPage ? new Request(url.pathname) : req, res.clone());
          return res;
        }).catch(() => null);
        if (hit) { event.waitUntil(net); return hit; }
        // Offline: clean URLs (/privacy) map to their cached .html file; anything else opens the app.
        return net.then((res) => res || (isPage
          ? cache.match(url.pathname.replace(/\/$/, '/index') + '.html').then((h) => h || cache.match('index.html'))
          : Response.error()));
      })
    )
  );
});
