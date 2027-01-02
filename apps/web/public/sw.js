// Caches only public app assets (hashed bundles, fonts, icons): never family HTML or API responses.
const CACHE_PREFIX = 'arbor-assets-'
const CACHE_NAME = `${CACHE_PREFIX}v1`

const isStaticAsset = (pathname) =>
  pathname.startsWith('/assets/') ||
  pathname.startsWith('/fonts/') ||
  pathname === '/apple-touch-icon.png' ||
  pathname === '/favicon.svg' ||
  pathname === '/icon-192.png' ||
  pathname === '/icon-512.png' ||
  pathname === '/icon-maskable-512.png'

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || request.mode === 'navigate') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return
  if (!isStaticAsset(url.pathname)) return

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request)
      if (cached !== undefined) return cached

      const response = await fetch(request)
      if (response.ok) {
        void cache.put(request, response.clone())
      }
      return response
    })
  )
})
