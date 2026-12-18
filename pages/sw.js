// The build replaces this token with a digest of every source in the shell.
const VERSION = '__TURTLEWATCH_ALPHA_VERSION__';
const SCOPE = self.registration.scope;
const PREFIX = `turtlewatch-static-alpha:${encodeURIComponent(SCOPE)}:`;
const CACHE = PREFIX + VERSION;
const ASSETS = [
  'index.html',
  'alpha.js',
  'sw.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'static/secure_store.js',
  'static/private_simulator.js',
  'static/personal_zone.js'
];
const URLS = ASSETS.map(path => new URL(path, SCOPE).href);
const SHELL = new Set(URLS);
const ROOT = new URL('./', SCOPE).href;
const INDEX = new URL('index.html', SCOPE).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(URLS.map(url => new Request(url, {cache: 'reload'})));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE)
      .map(name => caches.delete(name)));
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING' || event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.search || url.hash) return;
  const key = request.mode === 'navigate' && url.href === ROOT ? INDEX : url.href;
  if (!SHELL.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(key) || fetch(request);
  })());
});
