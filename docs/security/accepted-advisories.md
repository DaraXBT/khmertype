# Accepted dependency advisories

None. The exception list in `config/audit-exceptions.json` is currently empty.

## Resolved

### GHSA-qx2v-qp2m-jg93 — PostCSS style-output escaping (resolved 2026-07-26)

Was temporarily accepted 2026-07-17 while Next.js pinned `postcss@8.4.31`. Resolved by
upgrading to `next@16.2.12` and adding a `package.json` `overrides` entry forcing
Next's nested `postcss` to 8.5.23 and `sharp` to 0.35.3 (both past their patched
versions). The overrides are safe here: PostCSS 8.5 is API-compatible with 8.4 for
Next's CSS pipeline (verified by full build + e2e), and `sharp` is only used by the
Next image optimizer, which KhmerType does not use (no `next/image` usage; `public/`
contains no images).

Remove the overrides when Next.js ships fixed versions of these dependencies directly.
