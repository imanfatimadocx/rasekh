// public/sw.js  — copy this file to your /public folder

self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(data.title ?? "Rasekh", {
      body: data.body ?? "",
      icon: "/images/rasekh-icon.png", // update to your actual icon path
      badge: "/images/rasekh-badge.png", // 96x96 monochrome, optional
      data: { link: data.link ?? "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = event.notification.data?.link ?? "/";
  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            client.focus();
            client.navigate(link);
            return;
          }
        }
        if (clients.openWindow) return clients.openWindow(link);
      }),
  );
});
