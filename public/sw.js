const version = 'krikbuzz-__HASH__'
const files = __FILES__
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('krikbuzz-') && key !== version) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (
    e.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    !files.includes(url.pathname)
  )
    return
  e.respondWith(
    caches
      .open(version)
      .then((cache) => cache.match(url.pathname))
      .then((hit) => hit || fetch(e.request)),
  )
})
self.addEventListener('push', (e) => {
  const { title, body } = e.data.json()
  e.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
    }),
  )
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then((list) => (list[0] ? list[0].focus() : self.clients.openWindow('/'))),
  )
})
