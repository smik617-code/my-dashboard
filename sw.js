const CACHE = "seungmi-dashboard-v4";
const SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./features/shared.js",
  "./features/sync.js",
  "./features/sms.js",
  "./features/money.js",
  "./features/life.js",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

function isNetworkFirst(url) {
  return /(?:^|\/)(?:config\.js|data\/campaigns\.json|data\/market\.json)$/.test(url.pathname);
}

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(req);
    if (cached) return cached;
    throw err;
  }
}

function shellStrategy(event, req) {
  return caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req);
    const update = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    if (cached) {
      event.waitUntil(update);
      return cached;
    }
    const res = await update;
    if (res) return res;
    return new Response("offline", { status: 503, headers: { "Content-Type": "text/plain;charset=utf-8" } });
  });
}

self.addEventListener("fetch", event => {
  const req = event.request;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.hostname === "my-dashboard-sync.yns-invito.workers.dev" || url.hostname.endsWith(".workers.dev")) return;
  if (req.method !== "GET") return;
  if (url.origin !== self.location.origin) return;
  event.respondWith(isNetworkFirst(url) ? networkFirst(req) : shellStrategy(event, req));
});
