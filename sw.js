// Offline-Cache für die App-Hülle. Bei Änderungen an Dateien VERSION erhöhen.
const VERSION = 'bestform-v6';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/plan.js',
  './js/dates.js',
  './js/store.js',
  './js/training.js',
  './js/goals.js',
  './js/templates.js',
  './js/ui.js',
  './js/views/today.js',
  './js/views/week.js',
  './js/views/goals.js',
  './js/views/checkin.js',
  './js/views/training.js',
  './js/views/data.js',
  './js/charts.js', './js/icons.js', './js/quotes.js', './js/support.js', './js/mood.js', './js/reminders.js', './js/views/help.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Netz zuerst (damit Updates sofort ankommen), Cache als Rückfall offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))),
  );
});
