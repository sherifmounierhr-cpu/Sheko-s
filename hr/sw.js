// Service worker, two jobs:
// 1) Speed: files whose address carries a version stamp (?v=...) never change, so they are kept on the phone and
//    served at once on the next visit; fonts and images are kept the same way. A new release has new addresses, so
//    nothing stale can be served. Pages (index.html) always ask the network first and only fall back to the kept copy
//    when offline. Anything that is not a plain GET of this site's own files (login, database calls) is never touched.
// 2) It shows the break and prayer alerts the server pushes to this phone, even when the portal is closed.
//    Every push must show a notification (iPhone cancels the address after silent pushes),
// so when the portal is open and visible the notification is shown without a sound instead of being skipped.
const KEEP = "everest-static-v1", MAX = 160;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== KEEP && k.startsWith("everest-static-")) await caches.delete(k);
  await self.clients.claim();
})()));

const fixed = (u) => u.searchParams.has("v") || /\/(fonts|img|dist\/chunks)\//.test(u.pathname) || u.pathname.endsWith("/icons.svg");
async function trim(cache) {
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX))) await cache.delete(k);
}
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.endsWith("/version.json") || u.pathname.endsWith("/sw.js")) return;
  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) { const c = await caches.open(KEEP); await c.put(req, res.clone()); }
        return res;
      } catch (err) {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }
  if (!fixed(u)) return;
  event.respondWith((async () => {
    const c = await caches.open(KEEP);
    const hit = await c.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.type === "basic") { await c.put(req, res.clone()); trim(c); }
    return res;
  })());
});

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { body: event.data ? event.data.text() : "" }; }
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const open = wins.some((w) => w.visibilityState === "visible");
    await self.registration.showNotification(d.title || "Everest", {
      body: d.body || "", tag: d.tag || "everest", renotify: true, dir: "rtl", lang: "ar",
      icon: "img/apple-touch-icon.png", badge: "img/apple-touch-icon.png",
      silent: open, data: { url: d.url || "./" },
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "./", self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const mine = wins.find((w) => w.url.startsWith(self.registration.scope));
    if (mine) { await mine.focus(); return; }
    await self.clients.openWindow(url);
  })());
});
