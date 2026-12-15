/* Otto sin conexión: guarda la app en el iPhone. Cambia VERSION en cada versión nueva. */
const VERSION = "otto-0.15.0";
const FILES = ["./", "pwa.js", "app.js", "banco.js", "cartera.js", "checklist.js", "core.js", "dietas.js", "familia.js", "icon-180.png", "icon-192.png", "icon-512.png", "img/entrecot.jpg", "img/pasta-burrata.jpg", "img/tostada-salmon.jpg", "index.html", "manifest.webmanifest", "niveles.js", "otto-logo-512.jpg", "otto-logo.png", "otto.js", "otto3d.js", "profiles.js", "sync.js", "three.min.js", "tique.js", "version.js", "viz.js", "xlsx.full.min.js"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))) /* siempre de la red, nunca de la caché del navegador */.then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.pathname.endsWith("/latest.json")) { e.respondWith(fetch(e.request).catch(() => caches.match(e.request))); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((r) => {
    if (r.ok && (u.origin === location.origin || u.host.endsWith("gstatic.com") || u.host.endsWith("googleapis.com"))) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return r;
  })));
});
