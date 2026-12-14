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
    const answer = fetch(e.request, { signal: AbortSignal.timeout(patience) }).then((r) => {
      if (!r.ok) throw new Error(`${r.status}`)
      return r
    })
    e.respondWith(answer.catch(async () => (await caches.match('/')) ?? Response.error()))
  } else if (files.includes(url.pathname)) {
    e.respondWith(caches.match(e.request).then((kept) => kept ?? fetch(e.request)))
  }
})
