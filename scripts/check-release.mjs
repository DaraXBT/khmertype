import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CORPUS_MANIFEST } from '../lib/corpus-metadata.ts';
import { SENTENCE_ENTRIES } from '../lib/sample-texts.ts';
import { VOCAB_ENTRIES } from '../lib/khmer-vocabulary.ts';
import { evaluateReleaseReadiness } from '../lib/release-review.ts';

const errors = [];

function readEvidence(role) {
  const record = CORPUS_MANIFEST.reviews.find((review) => review.role === role);
  if (!record) return null;
  const path = resolve(process.cwd(), record.evidencePath);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    errors.push(`Could not parse ${record.evidencePath}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

const entries = [
  ...SENTENCE_ENTRIES.map((entry) => ({ ...entry, kind: 'sentence' })),
  ...VOCAB_ENTRIES.map((entry) => ({ ...entry, kind: 'vocabulary' })),
];

let result;
try {
  result = evaluateReleaseReadiness({
    manifest: CORPUS_MANIFEST,
    entries,
    languageEvidence: readEvidence('khmer-language'),
    usabilityEvidence: readEvidence('nida-usability'),
  });
} catch (error) {
  result = {
    ready: false,
    blockers: [`Review evidence is malformed: ${error instanceof Error ? error.message : String(error)}`],
  };
}

const blockers = [...errors, ...result.blockers];
if (blockers.length > 0) {
  console.error('Release readiness: BLOCKED');
  for (const blocker of blockers) console.error(`- ${blocker}`);
  process.exitCode = 1;
} else {
  console.log(`Release readiness: APPROVED (${entries.length} independently reviewed corpus entries)`);
}
