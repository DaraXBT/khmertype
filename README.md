# KhmerType — ការប្រលងវាយអក្សរខ្មែរ

A Khmer-first typing test with deterministic Unicode grapheme scoring, Khmer encoding normalization, NiDA keyboard guidance, and local-only history.

## Features

- **Unicode 17 grapheme scoring** — stable UAX #29 boundaries across supported browsers
- **Khmer normalization** — visually equivalent Khmer encoding orders score identically
- **Reviewed target orthography** — curated COENG TA/DA choices survive into NiDA key guidance
- **Multiple test modes** — Time, Graphemes, Practice, and Custom
- **GPM primary metric** — correct grapheme clusters per minute, including whitespace and punctuation
- **Long timed targets** — 2,000 graphemes prevent text exhaustion in 120-second tests
- **NiDA key guidance** — shortest physical-key plans, including multi-character shortcuts
- **Versioned local history** — v1 scores remain visible but are never compared with v2 scores
- **IME and mobile support** — composition is scored only after the IME commits it
- **Four themes, sound feedback, keyboard shortcuts, and local-only persistence**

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
| `npm test` | Run unit and integration tests |
| `npm run test:coverage` | Run tests and enforce 80% line, branch, and function coverage |
| `npm run check:accuracy` | Audit scoring behavior |
| `npm run check:corpus` | Audit corpus structure, NiDA coverage, and pinned COENG TA/DA predictions |
| `npm run check:bundle` | Confirm development-only audit assets are absent from the production build |
| `npm run check:ux` | Run static UX regression guards |
| `npm run check:release` | Require independent language and NiDA usability evidence |
| `npm run review:corpus:export` | Generate the deterministic corpus review TSV |
| `npm run review:corpus:import` | Validate a returned TSV and create normalized evidence |
| `npm run test:e2e` | Build and run Chromium desktop plus WebKit mobile tests |
| `npm run check:security` | Audit dependencies against the expiring reviewed exception policy |

## What v2 counts

Targets and committed input are split into Unicode 17 extended grapheme clusters. For example, **ខ្ញុំ** is one grapheme, while **ទឹក** is two (`ទឹ` + `ក`). This is a deterministic Unicode metric; it does not guess orthographic-syllable or word boundaries in unspaced Khmer text.

Curated targets retain their reviewed COENG TA (`្ត`) or COENG DA (`្ដ`) codepoint after NFC and SIL encoding-order normalization, so the NiDA guide can teach the intended consonant key. Input comparison still applies SIL's visual-equivalence normalization, so either identical-looking COENG form scores as correct. This does not change the v2 score definition.

The textarea always retains exactly what the user typed. Normalization is applied only to the comparison value, so an equivalent sequence such as **ខែ្មរ** can match canonical **ខ្មែរ** without rewriting the user's input. Extra spaces remain extra graphemes and reduce accuracy.

Scoring changes are versioned. Existing records without a version are read as v1, new records use v2, and personal bests are compared only within the same version.

## Corpus

The compact editorial corpus is declared in `lib/sample-texts.ts` and `lib/khmer-vocabulary.ts`. Its review metadata is in `lib/corpus-metadata.ts`. Shipped entries must be canonical, unique, covered by the NiDA key map, and independently approved by a fluent Khmer reviewer before the manifest is marked ready.

`npm run check:corpus` also runs a development-only COENG TA/DA audit pinned to commit `033f214` of `khmer-coeng-tada-corrector`. Its WASM model is committed for deterministic, network-free CI but is never imported by the app or shipped to browsers. Model disagreements are review findings, not automatic linguistic authority; an intentional disagreement requires an exact, reasoned exception and the independent language review remains final.

Practice mode includes six visible categories with at least twenty words each. Timed and fixed-grapheme targets are assembled locally from the editorial sentence core; no remote corpus or API is required. The current manifest remains `pending` until the language and physical-NiDA reviews described in [docs/reviews/README.md](docs/reviews/README.md) are complete.

## Technical sources

- [Awesome Khmer Language](https://github.com/seanghay/awesome-khmer-language) — research index
- [Proposed Khmer encoding structure](https://www.unicode.org/L2/L2022/22290-khmer-encoding.pdf)
- [W3C Khmer layout requirements](https://www.w3.org/International/sealreq/khmer/)
- [SIL Khmer normalizer](https://github.com/sillsdev/khmer-normalizer)
- [Khmer COENG TA/DA corrector](https://github.com/seanghay/khmer-coeng-tada-corrector)
- [Unicode Text Segmentation, UAX #29](https://www.unicode.org/reports/tr29/)
- [MIT Khmer Unicode NiDA layout](https://github.com/socheatsok78/khmer-unicode-keyboard-for-macos)

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for attribution.

## Security status

The current supported Next.js release still pins a PostCSS version affected by one moderate advisory. Its constrained reachability analysis and 2026-08-17 review deadline are documented in [docs/security/accepted-advisories.md](docs/security/accepted-advisories.md). High and critical advisories always fail CI.

## License

MIT. See [LICENSE](LICENSE).
