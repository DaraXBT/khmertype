import type { NextConfig } from 'next';
import path from 'path';
import { fileURLToPath } from 'url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const isProduction = process.env.NODE_ENV === 'production';

// Statically prerendered App Router pages ship inline RSC payload scripts, so
// a nonce/hash-only script-src would break hydration; Next's CSP guide
// prescribes 'unsafe-inline' for static rendering. External script/style/
// connect origins stay blocked, which is the main exfiltration vector.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // No upgrade-insecure-requests: WebKit applies it to http://localhost
  // (breaking local prod runs and CI e2e); HSTS already enforces https on
  // real deployments.
].join('; ');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    root: projectRoot,
  },
  experimental: {
    // Dev filesystem caching is default since 16.1; the build-side cache
    // still needs the flag and cuts CI build times.
    turbopackFileSystemCacheForBuild: true,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          // CSP and HSTS only make sense on the deployed HTTPS origin; in dev
          // they would block HMR websockets and eval-based refresh.
          ...(isProduction
            ? [
                { key: 'Content-Security-Policy', value: contentSecurityPolicy },
                {
                  key: 'Strict-Transport-Security',
                  value: 'max-age=63072000; includeSubDomains',
                },
              ]
            : []),
        ],
      },
      {
        // Per Next's PWA guide: the service worker must never be served
        // stale (updates are byte-compared), and gets its own tight CSP.
        // Listed AFTER the catch-all — matching entries apply in order and
        // the last one wins per header key.
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
