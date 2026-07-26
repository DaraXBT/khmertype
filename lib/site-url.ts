/**
 * Canonical site origin for absolute URLs in metadata, robots, and the
 * sitemap. Prefers an explicit NEXT_PUBLIC_SITE_URL, then Vercel's production
 * domain, then localhost for local builds.
 */
export function getSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return 'http://localhost:3000';
}
