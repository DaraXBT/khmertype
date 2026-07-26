# Vendored COENG TA/DA audit engine

These files come from [`seanghay/khmer-coeng-tada-corrector`](https://github.com/seanghay/khmer-coeng-tada-corrector) at commit `033f214ce275838c74e282d37ac890e78eed612f`:

- `ctda.js` — generated Emscripten Node/WASM wrapper
- `ctda.wasm` — inference engine with the model weights embedded
- `LICENSE` — upstream MIT license

Their SHA-256 values are pinned in `config/coeng-audit.json` and verified before the corpus audit runs. Update the commit, artifacts, hashes, corpus findings, and attribution together. These assets are imported only by `scripts/audit-coeng-orthography.mjs`; application code must not import them or copy them into `public/`.
