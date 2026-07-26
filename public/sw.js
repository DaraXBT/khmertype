/*
 * KhmerType offline service worker.
 *
 * The app is a single static page with hashed immutable assets, so the
 * strategy is small and safe:
 *   - navigations: network-first, falling back to the cached shell — a
 *     deploy is picked up on the next online visit, and offline visits
 *     keep working;
 *   - hashed build assets (/_next/static, icons): cache-first — their
 *     URLs change when their content changes.
 *
 * Hand-rolled on purpose: Next's own PWA guide punts offline support to a
 * webpack-only plugin, and this project builds with Turbopack.
 */

const CACHE_NAME = 'khmertype-v1';
const SHELL_URL = '/';

const STATIC_PREFIXES = ['/_next/static/', '/icons/'];
const STATIC_PATHS = ['/icon.svg', '/apple-icon.png', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(SHELL_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(pathname) {
  return (
    STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    STATIC_PATHS.includes(pathname)
  );
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}

async function shellNetworkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      const cache = await caches.open(CACHE_NAME);
      await cache.put(SHELL_URL, copy);
    }
    return response;
  } catch (error) {
    const cached = await caches.match(SHELL_URL);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(shellNetworkFirst(request));
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(request));
  }
});
