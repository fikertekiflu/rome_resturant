// Rome service worker: shows notifications and opens the right page when one is tapped.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const same = tabs.find((t) => t.url === url) || tabs.find((t) => new URL(t.url).origin === self.location.origin);
    if (same) {
      await same.focus();
      if (same.url !== url && 'navigate' in same) await same.navigate(url);
      return;
    }
    await self.clients.openWindow(url);
  })());
});

// Ready for server push later (needs HTTPS + VAPID keys).
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(self.registration.showNotification(data.title || 'Rome', {
    body: data.body, tag: data.tag, data: { url: data.url || '/' },
    icon: '/icon-192.png', badge: '/badge.png',
  }));
});
