import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { SENTENCE_ENTRIES } from '../lib/sample-texts.ts';
import { VOCAB_ENTRIES } from '../lib/khmer-vocabulary.ts';
import { createCorpusReviewTsv } from '../lib/release-review.ts';

function readOutputPath(argv) {
  const index = argv.indexOf('--out');
  if (index === -1) return 'artifacts/corpus-review-v2.tsv';
  if (!argv[index + 1]) throw new Error('Usage: npm run review:corpus:export -- --out <path>');
  return argv[index + 1];
}

const entries = [
  ...SENTENCE_ENTRIES.map((entry) => ({ ...entry, kind: 'sentence' })),
  ...VOCAB_ENTRIES.map((entry) => ({ ...entry, kind: 'vocabulary' })),
];
const outputPath = resolve(process.cwd(), readOutputPath(process.argv.slice(2)));
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, createCorpusReviewTsv(entries), 'utf8');
console.log(`Wrote ${entries.length} review rows to ${outputPath}`);
