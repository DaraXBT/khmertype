// Registers the offline service worker once per page load (Next's
// instrumentation-client convention — runs before hydration on the client).
// Production only: a service worker in dev would cache-shadow HMR output.
if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  process.env.NODE_ENV === 'production'
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .catch(() => {
        // Offline support is progressive enhancement; registration failure
        // must never surface to the typing experience.
      });
  });
}

export {};
