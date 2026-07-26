# KhmerType v2 independent review

KhmerType v2 cannot be marked release-ready until two distinct people complete these reviews. Public metadata uses role IDs rather than names.

Before exporting a review pack, run `npm run check:corpus`. The pinned COENG TA/DA model is a deterministic second opinion over every curated entry. Resolve each disagreement in the corpus or add a narrowly scoped, reasoned exception in `config/coeng-audit.json`; the human reviewer still makes the final language decision.

## 1. Khmer language review

The reviewer identified as `khmer-reviewer-01` must be fluent in written Khmer and review all 42 sentences and 125 practice words.

1. Run the corpus preflight and generate the deterministic review pack:

   ```bash
   npm run check:corpus
   npm run review:corpus:export
   ```

2. Send `artifacts/corpus-review-v2.tsv` to the reviewer. They must leave the ID, text, and SHA-256 columns unchanged and fill every `decision` with `approved`, `change-requested`, or `rejected`. Changes and rejections require a suggestion or note.
3. Import the returned file using the real completion date:

   ```bash
   npm run review:corpus:import -- --input path/to/returned.tsv --reviewed-at YYYY-MM-DD
   ```

4. Apply requested corrections without changing IDs or reordering entries. Export a new pack and obtain approval again because changed text has a new hash.

## 2. NiDA usability review

The distinct reviewer identified as `nida-reviewer-01` must be a regular physical NiDA keyboard user. Follow [nida-usability-v2.md](nida-usability-v2.md), then copy and complete `evidence/nida-usability-v2.example.json` as `evidence/nida-usability-v2.json`.

## 3. Release check

After both reviews are approved, update `lib/corpus-metadata.ts` so both review records contain the real dates and `approved` decisions, then set the manifest status to `approved`.

```bash
npm run check:release
```

This command intentionally fails while evidence is absent, incomplete, stale, or attributed to the same person.
