/* Keeps the big Python (about 12 MB) and SQL engines in this browser after the first download,
   so later visits start fast and also work with a weak connection. Only those engine files are touched;
   every other request goes to the network as normal. */
var CACHE = 'tj-engines-v1';
var KEEP = ['/assets/vendor/pyodide/', '/assets/vendor/sqljs/'];

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('tj-engines-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  var hit = KEEP.some(function (p) { return u.pathname.indexOf(p) === 0; });
  if (!hit || req.headers.has('range')) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req).then(function (m) {
      if (m) return m;
      return fetch(req).then(function (r) {
        if (r && r.status === 200 && r.type === 'basic') { c.put(req, r.clone()).catch(function () {}); }
        return r;
      });
    });
  }));
});
