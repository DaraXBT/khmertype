# KhmerType — ការប្រលងវាយអក្សរខ្មែរ

[![CI](https://github.com/DaraXBT/khmertype/actions/workflows/ci.yml/badge.svg)](https://github.com/DaraXBT/khmertype/actions/workflows/ci.yml)

A Khmer-first typing test with deterministic Unicode grapheme scoring, Khmer encoding normalization, NiDA keyboard guidance, targeted weakness drills, and local-only history. Works fully offline.

**Live: [khmertype.vercel.app](https://khmertype.vercel.app)**

## Features

- **Unicode 17 grapheme scoring** — stable UAX #29 boundaries across supported browsers
- **Khmer normalization** — visually equivalent Khmer encoding orders score identically
- **Reviewed target orthography** — curated COENG TA/DA choices survive into NiDA key guidance
- **Multiple test modes** — Time, Graphemes, Practice (six word categories), and Custom
- **Weak-cluster drills** — the *tricky* practice category analyzes your replay history and builds drills from the clusters you miss most
- **Progress tracking** — GPM trend across your recent tests, plus your tricky clusters, in the history panel
- **GPM primary metric** — correct grapheme clusters per minute, with accuracy, consistency, and a GPM-over-time chart against your personal best
- **Wrong-layout detection** — typing on a Latin layout is noticed at the keydown level (even in strict mode) and escalates to per-OS help for switching to or installing a Khmer keyboard
- **NiDA learning aids** — on-screen keyboard that mirrors physical key presses (and flashes errors), shortest-key-plan hints per cluster, and an explicit cue that plain Space types an invisible ZWSP while Shift+Space types a real space
- **Monkeytype-inspired feel** — gliding cluster-aware caret, focus mode that fades the chrome while typing, out-of-focus blur, smooth line scrolling, and animated results
- **Offline PWA** — installable, and the whole app works with no connection after the first visit
- **Versioned local history** — v1/v2 scores remain visible but are never compared with v3 scores
- **IME and mobile support** — composition is scored only after the IME commits it
- **Four themes** (with live preview in the command menu), sound feedback, keyboard shortcuts, and local-only persistence — no accounts, no tracking, nothing leaves the browser

## Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run typecheck` | Type-check application and tests |
| `npm run lint` | Run ESLint (typescript-eslint + react-hooks) |
| `npm test` | Run unit and integration tests |
| `npm run test:coverage` | Run tests and enforce 80% line, branch, and function coverage |
| `npm run check:accuracy` | Audit scoring behavior, including corpus-wide completion invariants |
| `npm run check:corpus` | Audit corpus structure, NiDA coverage, and pinned COENG TA/DA predictions |
| `npm run check:bundle` | Confirm development-only audit assets are absent from the production build |
| `npm run check:ux` | Run static UX regression guards |
| `npm run check:release` | Require independent language and NiDA usability evidence |
| `npm run review:corpus:export` | Generate the deterministic corpus review TSV |
| `npm run review:corpus:import` | Validate a returned TSV and create normalized evidence |
| `npm run test:e2e` | Build and run Chromium desktop plus WebKit mobile tests |
| `npm run check:security` | Audit dependencies against the expiring reviewed exception policy |

## What the score counts

Targets and committed input are split into Unicode 17 extended grapheme clusters. For example, **ខ្ញុំ** is one grapheme, while **ទឹក** is two (`ទឹ` + `ក`). This is a deterministic Unicode metric; it does not guess orthographic-syllable or word boundaries in unspaced Khmer text.

Curated targets retain their reviewed COENG TA (`្ត`) or COENG DA (`្ដ`) codepoint after NFC and SIL encoding-order normalization, so the NiDA guide can teach the intended consonant key. Input comparison still applies SIL's visual-equivalence normalization, so either identical-looking COENG form scores as correct.

The textarea always retains exactly what the user typed. Normalization is applied only to the comparison value, so an equivalent sequence such as **ខែ្មរ** can match canonical **ខ្មែរ** without rewriting the user's input. Extra spaces remain extra graphemes and reduce accuracy.

Scoring changes are versioned; the current version is **v3**. A test completes only when the final target cluster is *committed* — a partially typed final cluster never ends the test early — and GPM sampling is robust to tab throttling and backspacing. Records without a version are read as v1, and personal bests are compared only within the same version. The independent review evidence required by `check:release` must target the current version.

## Corpus

The compact editorial corpus is declared in `lib/sample-texts.ts` and `lib/khmer-vocabulary.ts`. Its review metadata is in `lib/corpus-metadata.ts`. Shipped entries must be canonical, unique, covered by the NiDA key map, and independently approved by a fluent Khmer reviewer before the manifest is marked ready.

`npm run check:corpus` also runs a development-only COENG TA/DA audit pinned to commit `033f214` of `khmer-coeng-tada-corrector`. Its WASM model is committed for deterministic, network-free CI but is never imported by the app or shipped to browsers. Model disagreements are review findings, not automatic linguistic authority; an intentional disagreement requires an exact, reasoned exception and the independent language review remains final.

Practice mode includes six visible word categories with at least twenty words each; the *tricky* category is derived at runtime from the user's own miss history over these same reviewed words, so it adds no new corpus entries. Timed and fixed-grapheme targets are assembled locally from the editorial sentence core; no remote corpus or API is required. The current manifest remains `pending` until the language and physical-NiDA reviews described in [docs/reviews/README.md](docs/reviews/README.md) are complete.

## Technical sources

- [Awesome Khmer Language](https://github.com/seanghay/awesome-khmer-language) — research index
- [Proposed Khmer encoding structure](https://www.unicode.org/L2/L2022/22290-khmer-encoding.pdf)
- [W3C Khmer layout requirements](https://www.w3.org/International/sealreq/khmer/)
- [SIL Khmer normalizer](https://github.com/sillsdev/khmer-normalizer)
- [Khmer COENG TA/DA corrector](https://github.com/seanghay/khmer-coeng-tada-corrector)
- [Unicode Text Segmentation, UAX #29](https://www.unicode.org/reports/tr29/)
- [MIT Khmer Unicode NiDA layout](https://github.com/socheatsok78/khmer-unicode-keyboard-for-macos)

The typing-feel design (caret motion, focus mode, out-of-focus behavior, keymap feedback) is inspired by [monkeytype](https://github.com/monkeytypegame/monkeytype); all behavior here is an independent implementation adapted to Khmer grapheme clusters.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for attribution.

## Security status

No dependency advisories are currently accepted — the audit exception list is empty and `npm audit` reports zero vulnerabilities (previously accepted PostCSS advisory resolved via `package.json` overrides; see [docs/security/accepted-advisories.md](docs/security/accepted-advisories.md)). High and critical advisories always fail CI.

## License

MIT. See [LICENSE](LICENSE).
