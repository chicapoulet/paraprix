'use strict';
/* Service worker : app utilisable hors ligne et notifications système. */

const CACHE = 'paraprix-v1';
const FILES = ['./', 'index.html', 'css/style.css', 'js/data.js', 'js/logic.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Réseau d'abord pour toujours avoir la dernière version ; le cache sert quand il n'y a pas de réseau.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request)
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// La page demande une alerte : on attend ici, pour qu'elle arrive même si l'app passe en arrière-plan.
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'alerte') return;
  const { delay, title, options } = e.data;
  e.waitUntil(new Promise((r) => setTimeout(r, delay)).then(() => self.registration.showNotification(title, options)));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const win = list[0];
    if (!win) return self.clients.openWindow('./?alerte=1');
    win.postMessage({ type: 'ouvrir-alerte' });
    return win.focus();
  }));
});
