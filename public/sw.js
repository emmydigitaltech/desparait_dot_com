self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: "Despr8", body: event.data ? event.data.text() : "" };
  }
  const target = data.url || "/";

  event.waitUntil(
    (async () => {
      // Messages and notifications carry a tag. If the person is already looking at that
      // exact page, skip the popup (the page updates live).
      if (data.tag) {
        const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        const watching = list.some((c) => {
          try {
            return (
              c.visibilityState === "visible" &&
              c.focused &&
              new URL(c.url).pathname === target.split("?")[0]
            );
          } catch (e) {
            return false;
          }
        });
        if (watching) return;
      }
      await self.registration.showNotification(data.title || "Despr8", {
        body: data.body || "",
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: data.tag || undefined,
        renotify: !!data.tag,
        data: { url: target },
      });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      if (list.length) {
        const c = list[0];
        return c.focus().then(() => c.navigate(url)).catch(() => self.clients.openWindow(url));
      }
      return self.clients.openWindow(url);
    })
  );
});