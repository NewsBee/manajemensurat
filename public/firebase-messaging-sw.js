/* Service worker untuk FCM. Tidak memuat data surat atau kredensial Firebase. */
self.addEventListener("push", event => {
  if (!event.data) return;
  let payload;
  try { payload = event.data.json(); } catch { return; }
  const notification = payload.notification || {};
  const data = payload.data || {};
  const url = data.url || payload.fcmOptions?.link || "/dashboard";
  event.waitUntil(self.registration.showNotification(notification.title || "Pembaruan surat", {
    body: notification.body || "Ada pembaruan pengajuan surat.",
    icon: "/untan-logo.png",
    data: { url },
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/dashboard", self.location.origin);
  if (target.origin !== self.location.origin || !target.pathname.startsWith("/dashboard/")) return;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async windows => {
    const existing = windows.find(window => window.url === target.href);
    if (existing) return existing.focus();
    return self.clients.openWindow(target.href);
  }));
});
