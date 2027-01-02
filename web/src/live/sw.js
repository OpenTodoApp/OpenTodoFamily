// Opens the app without a network. The build fills in the files and a version that changes with them.
const files = __FILES__
const cacheName = 'family-__VERSION__'
/** How long to wait for a network that is there but leads nowhere, as in a store. */
const patience = 3000

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(files.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n !== cacheName).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  if (e.request.mode === 'navigate') {
    if (url.pathname !== '/') return // not the app: such as the way back from a sign-in in front of the server
    const answer = fetch(e.request, { signal: AbortSignal.timeout(patience) }).then((r) => {
      // That sign-in, here or elsewhere: the server answers the app's page with none of these.
      if (r.type === 'opaqueredirect' || r.status === 401 || r.status === 403) return r
      if (!r.ok) throw new Error(`${r.status}`)
      return r
    })
    e.respondWith(answer.catch(async () => (await caches.match('/')) ?? Response.error()))
  } else if (files.includes(url.pathname)) {
    e.respondWith(caches.match(e.request).then((kept) => kept ?? fetch(e.request)))
  }
})

// The server has already chosen words that say nothing of the home.
self.addEventListener('push', (e) => {
  const { kind, title, open } = e.data.json()
  e.waitUntil(self.registration.showNotification(title, { tag: kind, icon: '/icon-192.png', data: open }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const open = new URL(e.notification.data, location.origin).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(async ([app]) => {
      if (!app) return self.clients.openWindow(open)
      await app.focus()
      return app.navigate(open)
    }),
  )
})
