const VERSION = '__TURTLEWATCH_SHELL_VERSION__';
const SCOPE = self.registration.scope;
const PREFIX = `turtlewatch-shell:${encodeURIComponent(SCOPE)}:`;
const CACHE = PREFIX + VERSION;
const SHELL_PATHS = ['/', '/manifest.webmanifest', '/static/index.html', '/static/style.css', '/static/manifest.webmanifest',
  '/static/app.js', '/static/absorption.js', '/static/calibration_extended.js', '/static/controls.js',
  '/static/cursor.js', '/static/draft_backup.js', '/static/draft_merge.js', '/static/language.js',
  '/static/medication.js', '/static/model_dependencies.js', '/static/optimizer.js', '/static/planning.js',
  '/static/planning_calendar.js', '/static/private_simulator.js', '/static/scenario_sync.js', '/static/scenario_transfer.js',
  '/static/personal_zone.js', '/static/secure_store.js', '/static/simthyr.js', '/static/simulator.js', '/static/state.js',
  '/static/hashimoto_analysis.js',
  '/static/private_report.js',
  '/static/widget_layout.js', '/static/widget_help.js', '/static/private_data.js', '/static/systemic.js', '/static/timeline.js'];
if (!VERSION.startsWith('__TURTLEWATCH_')) SHELL_PATHS.push('/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png');
const scoped = path => new URL(path.replace(/^\//,''), SCOPE).href;
const SHELL = SHELL_PATHS.map(scoped);
const ALLOWED = new Set(SHELL);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL.map(url => new Request(url, {cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.search && url.search !== `?v=${VERSION}`) return;
  url.search = '';
  url.hash = '';
  if (!ALLOWED.has(url.href)) return;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(url.href)).then(cached => cached || fetch(request)));
});
