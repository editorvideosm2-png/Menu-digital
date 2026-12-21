/* El Asador J"A — Service Worker: caché offline básico.
   Sube el número de versión cada vez que cambies HTML/CSS/JS. */
var CACHE = "asador-ja-v6";

var PRECACHE = [
  "./",
  "index.html",
  "css/styles.css",
  "js/app.js",
  "js/config.js",
  "data/menu.json",
  "manifest.webmanifest",
  "img/logo.webp",
  "img/fondo.webp",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (claves) {
      return Promise.all(claves.map(function (k) {
        return k !== CACHE ? caches.delete(k) : null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Estrategia: red primero para el menú (datos frescos), luego caché.
// Para imágenes y estáticos: caché primero, red de respaldo.
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  var esMenu = url.pathname.indexOf("menu.json") !== -1;

  if (esMenu) {
    e.respondWith(
      fetch(e.request)
        .then(function (res) {
          var copia = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copia); });
          return res;
        })
        .catch(function () { return caches.match(e.request); })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(function (cached) {
      if (cached) return cached;
      return fetch(e.request).then(function (res) {
        if (res && res.status === 200 && e.request.method === "GET") {
          var copia = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copia); });
        }
        return res;
      });
    })
  );
});
