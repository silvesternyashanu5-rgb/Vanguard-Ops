// Self-unregistering cleanup service worker: clears legacy /sw.js registrations so the app loads fresh.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
      } catch {
        // Ignore cache cleanup failures
      }
      try {
        await self.registration.unregister();
      } catch {
        // Ignore unregister failures
      }
      try {
        const windowClients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of windowClients) {
          if ('navigate' in client) {
            await client.navigate(client.url).catch(() => {});
          }
        }
      } catch {
        // Ignore client navigation failures
      }
    })()
  );
});
