/* Cabina: caché sin conexión.
   Fuentes, imágenes y scripts con nombre fijo por versión: primero la caché.
   Páginas: primero la red, con la caché de respaldo si no hay señal (útil en la puerta de embarque). */
var VERSION = 'cabina-v2';
var ESTATICOS = VERSION + '-estaticos', PAGINAS = VERSION + '-paginas';
var INICIO = ['/', '/checkin/', '/staff/', '/estado/', '/assets/css/cabina.css', '/assets/css/staff.css', '/assets/js/vendor/qrcode.js', '/assets/js/vendor/jsQR.js', '/assets/marca/logo-horizontal-blanco.svg'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(PAGINAS).then(function (c) { return c.addAll(INICIO); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf(VERSION) !== 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (ev) {
  var r = ev.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (/\.(webp|png|jpg|svg|ico|woff2)$/.test(u.pathname) || u.pathname.indexOf('/assets/js/partes/') === 0) {
    ev.respondWith(caches.open(ESTATICOS).then(function (c) {
      return c.match(r).then(function (m) {
        return m || fetch(r).then(function (res) { if (res.ok) c.put(r, res.clone()); return res; });
      });
    }));
    return;
  }
  ev.respondWith(fetch(r).then(function (res) {
    if (res.ok) { var copia = res.clone(); caches.open(PAGINAS).then(function (c) { c.put(r, copia); }); }
    return res;
  }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match('/'); }); }));
});
