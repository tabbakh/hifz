/* Service worker de Hifz : l'application et le texte du Coran restent disponibles hors connexion. */
const VERSION = "hifz-v11";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== "hifz-data").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
    if (hit) return hit;
    throw err;
  }
}
async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // l'audio (requêtes partielles) passe directement par le réseau
  if (url.hostname === "cdn.mp3quran.net" || req.headers.has("range")) return;
  if (url.origin === location.origin) { e.respondWith(networkFirst(req, VERSION)); return; }
  if (url.hostname === "api.alquran.cloud") { e.respondWith(cacheFirst(req, "hifz-data")); return; }
  if (url.hostname.endsWith("mp3quran.net")) { e.respondWith(networkFirst(req, "hifz-data")); return; }
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") { e.respondWith(cacheFirst(req, "hifz-data")); return; }
});
