/* WISP admin service worker: web push only (no caching, so data is never stale). */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "WISP", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // Open app: refresh the list, play the in-app sound.
      wins.forEach((c) => c.postMessage({ type: "wisp-push", kind: data.kind || "new" }));
      if (self.navigator.setAppBadge) self.navigator.setAppBadge().catch(() => {});
      await self.registration.showNotification(data.title || "WISP", {
        body: data.body || "",
        tag: data.tag,
        icon: "/admin-icon-192.png",
        badge: "/admin-badge-96.png",
        data: { url: data.url || "/admin" },
        lang: "el",
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/admin", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = wins.find((c) => new URL(c.url).pathname.startsWith("/admin"));
      if (open) {
        await open.focus();
        return open.navigate(url).catch(() => {});
      }
      return self.clients.openWindow(url);
    })(),
  );
});
