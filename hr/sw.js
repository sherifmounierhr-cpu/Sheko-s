// Service worker: shows the break and prayer alerts the server pushes to this phone, even when the portal is closed.
// It never caches anything. Every push must show a notification (iPhone cancels the address after silent pushes),
// so when the portal is open and visible the notification is shown without a sound instead of being skipped.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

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
