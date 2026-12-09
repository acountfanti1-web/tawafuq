// النسخة القديمة انتقلت: امسح المحفوظ، ألغِ نفسك، وودّي المستخدم للرابط الجديد
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate('https://tawafuq-3i0.pages.dev/');
})()));
