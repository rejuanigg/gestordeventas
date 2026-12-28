// Service worker mínimo: la app necesita internet para los datos (API),
// pero la "cáscara" (HTML, JS, CSS) queda en caché para abrir rápido.
const CACHE = 'ensaladas-v4'

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api')) return

  // Red primero (siempre la versión nueva); si no hay conexión, lo guardado.
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(request, copy))
        }
        return res
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match('/'))),
  )
})

// Notificaciones push: aviso de pedidos que se acercan.
self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { title: 'LUJU', body: event.data?.text() } }
  event.waitUntil(
    self.registration.showNotification(data.title || 'LUJU', {
      body: data.body || '',
      tag: data.tag,
      icon: '/app/icon-192.png',
      badge: '/app/favicon.png',
      data: { url: data.url || '/' },
      renotify: Boolean(data.tag),
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => new URL(c.url).origin === self.location.origin)
      return open ? open.focus() : self.clients.openWindow(url)
    }),
  )
})
