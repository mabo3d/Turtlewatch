// Change the shell cache when the deployed app changes so installed PWAs do
// not keep serving an older HTML/JavaScript shell after a Pages deployment.
const CACHE = 'turtlewatch-shell-v5';
const SHELL_PATHS = ['/', '/manifest.webmanifest', '/static/index.html', '/static/style.css', '/static/manifest.webmanifest',
  '/static/app.js', '/static/absorption.js', '/static/calibration_extended.js', '/static/controls.js',
  '/static/cursor.js', '/static/draft_backup.js', '/static/draft_merge.js', '/static/language.js',
  '/static/medication.js', '/static/model_dependencies.js', '/static/optimizer.js', '/static/planning.js',
  '/static/planning_calendar.js', '/static/private_simulator.js', '/static/scenario_sync.js', '/static/scenario_transfer.js',
  '/static/personal_zone.js', '/static/secure_store.js', '/static/simthyr.js', '/static/simulator.js', '/static/state.js',
  '/static/hashimoto_analysis.js',
  '/static/private_report.js',
  '/static/widget_layout.js', '/static/widget_help.js', '/static/private_data.js', '/static/systemic.js', '/static/timeline.js'];
const scoped = path => new URL(path.replace(/^\//,''), self.registration.scope).href;
const SHELL = SHELL_PATHS.map(scoped);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.pathname.split('/').includes('api')) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (!response.ok) return response;
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(request, copy));
    return response;
  }).catch(() => {
    if (request.destination === 'script' || request.destination === 'style' || request.destination === 'document') return caches.match(request).then(hit => hit || caches.match(scoped('/static/index.html')));
    return caches.match(request);
  })));
});
