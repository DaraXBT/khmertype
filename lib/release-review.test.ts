import assert from 'node:assert/strict';
import test from 'node:test';
import type { CorpusEntry, CorpusManifest } from './corpus-metadata.ts';
import {
  REQUIRED_NIDA_SCENARIOS,
  createCorpusReviewTsv,
  evaluateReleaseReadiness,
  hashCorpusText,
  parseCorpusReviewTsv,
  type CorpusLanguageReviewEvidence,
  type NidaUsabilityEvidence,
  type ReviewableCorpusEntry,
} from './release-review.ts';

const entries: ReviewableCorpusEntry[] = [
  { id: 'sentence-common-01', kind: 'sentence', category: 'common', text: 'ខ្មែរ' },
  { id: 'word-everyday-01', kind: 'vocabulary', category: 'everyday', text: 'សួស្តី' },
];

function manifest(reviewStatus: 'pending' | 'approved' = 'approved'): CorpusManifest {
  return {
    version: '2.0.0',
    locale: 'km',
    license: 'MIT',
    reviewStatus,
    reviews: [
      {
        reviewerId: 'khmer-reviewer-01',
        role: 'khmer-language',
        decision: reviewStatus,
        reviewedAt: reviewStatus === 'approved' ? '2026-07-17' : null,
        evidencePath: 'docs/reviews/evidence/corpus-language-v2.json',
      },
      {
        reviewerId: 'nida-reviewer-01',
        role: 'nida-usability',
        decision: reviewStatus,
        reviewedAt: reviewStatus === 'approved' ? '2026-07-17' : null,
        evidencePath: 'docs/reviews/evidence/nida-usability-v2.json',
      },
    ],
    methodology: 'Independent language and NiDA usability review.',
  };
}

function languageEvidence(
  overrides: Partial<CorpusLanguageReviewEvidence> = {},
): CorpusLanguageReviewEvidence {
  return {
    schemaVersion: 1,
    corpusVersion: '2.0.0',
    reviewerId: 'khmer-reviewer-01',
    role: 'khmer-language',
    reviewedAt: '2026-07-17',
    decision: 'approved',
    entries: entries.map((entry) => ({
      id: entry.id,
      textSha256: hashCorpusText(entry.text),
      decision: 'approved',
    })),
    ...overrides,
  };
}

function usabilityEvidence(
  overrides: Partial<NidaUsabilityEvidence> = {},
): NidaUsabilityEvidence {
  return {
    schemaVersion: 1,
    appVersion: '0.1.0',
    metricsVersion: 3,
    reviewerId: 'nida-reviewer-01',
    role: 'nida-usability',
    reviewedAt: '2026-07-17',
    decision: 'approved',
    scenarios: REQUIRED_NIDA_SCENARIOS.map((id) => ({ id, status: 'passed' })),
    findings: [],
    ...overrides,
  };
}

test('corpus text hashes are deterministic and change with the reviewed text', () => {
  assert.equal(hashCorpusText('ខ្មែរ'), hashCorpusText('ខ្មែរ'));
  assert.notEqual(hashCorpusText('ខ្មែរ'), hashCorpusText('ខ្មែរថ្មី'));
  assert.match(hashCorpusText('ខ្មែរ'), /^[a-f0-9]{64}$/);
});

test('corpus review export is deterministic, complete, and TSV-safe', () => {
  const exported = createCorpusReviewTsv([
    ...entries,
    {
      id: 'sentence-common-02',
      kind: 'sentence',
      category: 'common',
      text: 'បន្ទាត់\tថ្មី\nមួយ',
    },
  ]);

  const lines = exported.trimEnd().split('\n');
  assert.equal(
    lines[0],
    'id\tkind\tcategory\ttext\ttext_sha256\tdecision\tsuggested_text\tnotes',
  );
  assert.equal(lines.length, 4);
  assert.match(lines[1], /^sentence-common-01\tsentence\tcommon\tខ្មែរ\t[a-f0-9]{64}/);
  assert.match(lines[2], /បន្ទាត់\\tថ្មី\\nមួយ/);
  assert.match(lines[3], /^word-everyday-01\tvocabulary\teveryday\tសួស្តី/);
});

test('completed corpus TSV imports normalized decisions without changing hashes', () => {
  const completed = createCorpusReviewTsv(entries)
    .trimEnd()
    .split('\n')
    .map((line, index) => {
      if (index === 0) return line;
      const fields = line.split('\t');
      fields[5] = 'approved';
      fields[7] = index === 1 ? 'Natural wording' : '';
      return fields.join('\t');
    })
    .join('\n');

  const reviews = parseCorpusReviewTsv(completed);
  assert.equal(reviews.length, entries.length);
  assert.deepEqual(reviews[0], {
    id: entries[0].id,
    textSha256: hashCorpusText(entries[0].text),
    decision: 'approved',
    notes: 'Natural wording',
  });
  assert.equal(reviews[1].textSha256, hashCorpusText(entries[1].text));
});

test('corpus TSV import rejects missing or invalid review decisions', () => {
  const exported = createCorpusReviewTsv(entries).trimEnd().split('\n');
  assert.throws(() => parseCorpusReviewTsv(exported.join('\n')), /decision/i);

  const invalid = exported.map((line, index) => {
    if (index === 0) return line;
    const fields = line.split('\t');
    fields[5] = 'maybe';
    return fields.join('\t');
  }).join('\n');
  assert.throws(() => parseCorpusReviewTsv(invalid), /decision/i);
});

test('release readiness approves only matching, complete, independent reviews', () => {
  const result = evaluateReleaseReadiness({
    manifest: manifest(),
    entries,
    languageEvidence: languageEvidence(),
    usabilityEvidence: usabilityEvidence(),
  });

  assert.equal(result.ready, true);
  assert.deepEqual(result.blockers, []);
});

test('release readiness rejects missing, stale, and changed corpus decisions', () => {
  const staleEntries = languageEvidence({
    entries: [
      {
        id: entries[0].id,
        textSha256: hashCorpusText('different text'),
        decision: 'approved',
      },
      {
        id: entries[1].id,
        textSha256: hashCorpusText(entries[1].text),
        decision: 'change-requested',
        suggestedText: 'សួស្ដី',
      },
    ],
  });

  const result = evaluateReleaseReadiness({
    manifest: manifest(),
    entries,
    languageEvidence: staleEntries,
    usabilityEvidence: usabilityEvidence(),
  });

  assert.equal(result.ready, false);
  assert.ok(result.blockers.some((blocker) => blocker.includes('hash')));
  assert.ok(result.blockers.some((blocker) => blocker.includes('change-requested')));
});

test('release readiness rejects reused identities and incomplete NiDA scenarios', () => {
  const result = evaluateReleaseReadiness({
    manifest: manifest(),
    entries,
    languageEvidence: languageEvidence(),
    usabilityEvidence: usabilityEvidence({
      reviewerId: 'khmer-reviewer-01',
      scenarios: [{ id: REQUIRED_NIDA_SCENARIOS[0], status: 'passed' }],
      findings: [{ severity: 'high', summary: 'Space hint does not match NiDA.' }],
    }),
  });

  assert.equal(result.ready, false);
  assert.ok(result.blockers.some((blocker) => blocker.includes('distinct')));
  assert.ok(result.blockers.some((blocker) => blocker.includes('scenario')));
  assert.ok(result.blockers.some((blocker) => blocker.includes('high')));
});

test('release readiness rejects manifest dates that do not match signed evidence', () => {
  const mismatched = manifest();
  mismatched.reviews[0].reviewedAt = '2026-07-18';
  mismatched.reviews[1].reviewedAt = '2026-07-19';

  const result = evaluateReleaseReadiness({
    manifest: mismatched,
    entries,
    languageEvidence: languageEvidence(),
    usabilityEvidence: usabilityEvidence(),
  });

  assert.equal(result.ready, false);
  assert.ok(result.blockers.some((blocker) => blocker.includes('language evidence date')));
  assert.ok(result.blockers.some((blocker) => blocker.includes('usability evidence date')));
});

test('pending manifest and absent evidence remain an explicit release blocker', () => {
  const result = evaluateReleaseReadiness({
    manifest: manifest('pending'),
    entries,
    languageEvidence: null,
    usabilityEvidence: null,
  });

  assert.equal(result.ready, false);
  assert.ok(result.blockers.some((blocker) => blocker.includes('pending')));
  assert.ok(result.blockers.some((blocker) => blocker.includes('language evidence')));
  assert.ok(result.blockers.some((blocker) => blocker.includes('usability evidence')));
});

test('reviewable entries retain the public corpus entry contract', () => {
  const publicEntries: CorpusEntry[] = entries;
  assert.deepEqual(publicEntries.map(({ id, category, text }) => ({ id, category, text })), [
    { id: 'sentence-common-01', category: 'common', text: 'ខ្មែរ' },
    { id: 'word-everyday-01', category: 'everyday', text: 'សួស្តី' },
  ]);
});
