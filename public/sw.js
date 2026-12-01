// Service Worker بسيط — Cache First مع Network Fallback
const CACHE = 'finance-os-v1'
const BASE = '/finance-os/'
const OFFLINE_URLS = [BASE, BASE + 'index.html', BASE + 'manifest.json', BASE + 'icon.svg']

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(OFFLINE_URLS).catch(() => {}))
  )
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  )
  self.clients.claim()
})

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  const url = new URL(e.request.url)
  // لا تُخزّن طلبات Supabase أو أي API خارجي
  if (url.origin !== self.location.origin) return

  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone()
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {})
        }
        return res
      })
      .catch(() =>
        caches.match(e.request).then(r => r || caches.match(BASE + 'index.html'))
      )
  )
})
