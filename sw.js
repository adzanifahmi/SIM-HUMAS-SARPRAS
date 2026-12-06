/**
 * Service Worker — Cache Aset Statis Saja (gas-scale-turbo2 §4.7)
 * PENTING: Endpoint API Google Apps Script TIDAK PERNAH di-cache oleh SW.
 */
var CACHE_NAME = 'sim-humas-static-v2.0.0';
var ASSETS = [
  './',
  './index.html',
  './css/style.css?v=2.0.0',
  './js/config.js?v=2.0.0',
  './js/ikon.js?v=2.0.0',
  './js/grafik.js?v=2.0.0',
  './js/logika.js?v=2.0.0',
  './js/demo.js?v=2.0.0',
  './js/api.js?v=2.0.0',
  './js/router.js?v=2.0.0',
  './js/pages-portal.js?v=2.0.0',
  './js/pages-media.js?v=2.0.0',
  './js/pages-sarpras.js?v=2.0.0',
  './js/app.js?v=2.0.0'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(function (c) { return c.addAll(ASSETS); }).catch(function () {}));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (req.url.indexOf('script.google.com') !== -1 || req.url.indexOf('/exec') !== -1) return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(function () { return caches.match('./index.html'); }));
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var clone = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, clone); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
