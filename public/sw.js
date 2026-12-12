// Service worker: shows browser push notifications sent from the admin panel.

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  // Only same-site relative links are honoured.
  const link =
    typeof data.link === "string" &&
    data.link.startsWith("/") &&
    !data.link.startsWith("//")
      ? data.link
      : "/dashboard";

  event.waitUntil(
    self.registration.showNotification(data.title || "Rasekh", {
      body: data.body || "",
      icon: "/images/Logo.png",
      badge: "/images/Logo.png",
      data: { link },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || "/dashboard";
  const target = new URL(link, self.location.origin).href;

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (new URL(client.url).origin === self.location.origin && "focus" in client) {
            return client.focus().then(() => client.navigate(target));
          }
        }
        if (clients.openWindow) return clients.openWindow(target);
      }),
  );
});
