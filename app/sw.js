// The planner at /app/ was retired Dec 2026. Replaces its old service worker: clear its caches, unregister, send open pages to the course.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate('/learn/');
})()));
