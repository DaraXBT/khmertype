# Accepted dependency advisory

## GHSA-qx2v-qp2m-jg93 — PostCSS style-output escaping

- **Status:** Temporarily accepted, moderate severity
- **Reviewed:** 2026-07-17
- **Review expires:** 2026-08-17
- **Dependency path:** `next@16.2.10 > postcss@8.4.31`
- **Required fixed version:** PostCSS 8.5.10 or newer through a supported Next.js release

Next.js 16.2.10 is the latest supported patch available at review time and still pins PostCSS 8.4.31. npm proposes Next.js 9.3.3 as its automatic fix; that is an incompatible downgrade and must not be applied.

The advisory concerns stringifying CSS containing an unescaped `</style>` sequence. KhmerType does not accept CSS, generate CSS from custom targets, or pass typed text through PostCSS. The only `dangerouslySetInnerHTML` usage installs a build-generated theme bootstrap containing repository-owned theme tokens; local storage selects a known theme key and cannot inject values into that script.

`npm run check:security` permits only this exact advisory for `next` and its nested `postcss`. High or critical vulnerabilities always fail. The exception also fails after its review date while the vulnerable dependency remains installed.
