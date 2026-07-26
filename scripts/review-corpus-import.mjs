import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { CORPUS_MANIFEST } from '../lib/corpus-metadata.ts';
import { SENTENCE_ENTRIES } from '../lib/sample-texts.ts';
import { VOCAB_ENTRIES } from '../lib/khmer-vocabulary.ts';
import { hashCorpusText, parseCorpusReviewTsv } from '../lib/release-review.ts';

function argumentValue(argv, name, fallback) {
  const index = argv.indexOf(name);
  if (index === -1) return fallback;
  if (!argv[index + 1]) throw new Error(`${name} requires a value.`);
  return argv[index + 1];
}

const argv = process.argv.slice(2);
const inputArg = argumentValue(argv, '--input');
const reviewedAt = argumentValue(argv, '--reviewed-at');
const reviewerId = argumentValue(argv, '--reviewer-id', 'khmer-reviewer-01');
const outputArg = argumentValue(
  argv,
  '--out',
  'docs/reviews/evidence/corpus-language-v2.json',
);

if (!inputArg || !reviewedAt) {
  throw new Error(
    'Usage: npm run review:corpus:import -- --input <review.tsv> --reviewed-at YYYY-MM-DD [--reviewer-id khmer-reviewer-01] [--out <path>]',
  );
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(reviewedAt)) {
  throw new Error('--reviewed-at must use YYYY-MM-DD.');
}
if (reviewerId === 'nida-reviewer-01') {
  throw new Error('The Khmer language reviewer must be distinct from nida-reviewer-01.');
}

const inputPath = resolve(process.cwd(), inputArg);
const reviews = parseCorpusReviewTsv(readFileSync(inputPath, 'utf8'));
const entries = [...SENTENCE_ENTRIES, ...VOCAB_ENTRIES];
const reviewsById = new Map(reviews.map((review) => [review.id, review]));
const currentIds = new Set(entries.map((entry) => entry.id));

for (const review of reviews) {
  if (!currentIds.has(review.id)) throw new Error(`Review contains unknown corpus ID ${review.id}.`);
  if (review.decision !== 'approved' && !review.suggestedText && !review.notes) {
    throw new Error(`Review ${review.id} needs a suggestion or note for ${review.decision}.`);
  }
}
for (const entry of entries) {
  const review = reviewsById.get(entry.id);
  if (!review) throw new Error(`Review is missing corpus ID ${entry.id}.`);
  if (review.textSha256 !== hashCorpusText(entry.text)) {
    throw new Error(`Review hash is stale for corpus ID ${entry.id}. Export a fresh review pack.`);
  }
}

const decision = reviews.every((review) => review.decision === 'approved')
  ? 'approved'
  : 'changes-requested';
const evidence = {
  schemaVersion: 1,
  corpusVersion: CORPUS_MANIFEST.version,
  reviewerId,
  role: 'khmer-language',
  reviewedAt,
  decision,
  entries: reviews,
};
const outputPath = resolve(process.cwd(), outputArg);
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
console.log(`Wrote ${decision} Khmer language evidence to ${outputPath}`);
