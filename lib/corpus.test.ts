import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeKhmerTargetText,
  segmentKhmerTargetText,
} from './khmer-segmenter.ts';
import { sampleTexts, SENTENCE_ENTRIES } from './sample-texts.ts';
import { KHMER_VOCAB, VOCAB_ENTRIES, getVocabWords } from './khmer-vocabulary.ts';
import { getInitialText } from './load-text.ts';
import { decomposeCluster } from './khmer-keymap.ts';
import { CORPUS_MANIFEST } from './corpus-metadata.ts';

const visibleCategories = [
  'everyday',
  'food',
  'school',
  'animals',
  'body',
  'nature',
] as const;

const reviewedCoengDaEntries = new Map([
  ['sentence-common-06', 'ខ្ញុំបានទូរស័ព្ទទៅកាន់មិត្តភក្ដិដើម្បីសួរសុខទុក្ខ។'],
  ['sentence-proverbs-02', 'បណ្ដាំអ្នកចាស់ ចូរកុំភ្លេចថាដំបូលផ្ទះបានការពារ។'],
  ['sentence-proverbs-06', 'មនុស្សល្អស្គាល់បានពីទង្វើ មិនមែនពីពាក្យសម្ដី។'],
  ['sentence-beginner-02', 'សួស្ដី! អ្នកសុខសប្បាយជាទេ?'],
  ['sentence-technology-07', 'ទូរស័ព្ទស្មាតហ្វូនដែលភ្ជាប់ជាមួយបណ្ដាញ ៥ជីអាចផ្ទុកទិន្នន័យបានច្រើនជាងមុន។'],
  ['word-school-13', 'ក្ដារខៀន'],
]);

test('curated corpus declares two independent review gates without fabricated approval', () => {
  assert.equal(CORPUS_MANIFEST.locale, 'km');
  assert.equal(CORPUS_MANIFEST.license, 'MIT');
  assert.equal(CORPUS_MANIFEST.reviewStatus, 'pending');
  assert.deepEqual(
    CORPUS_MANIFEST.reviews.map(({ reviewerId, role, decision }) => ({
      reviewerId,
      role,
      decision,
    })),
    [
      {
        reviewerId: 'khmer-reviewer-01',
        role: 'khmer-language',
        decision: 'pending',
      },
      {
        reviewerId: 'nida-reviewer-01',
        role: 'nida-usability',
        decision: 'pending',
      },
    ],
  );
  assert.equal(new Set(CORPUS_MANIFEST.reviews.map((review) => review.reviewerId)).size, 2);
});

test('curated corpus entries have stable unique IDs and text', () => {
  assert.ok(SENTENCE_ENTRIES.length >= 36);
  assert.ok(VOCAB_ENTRIES.length >= 120);

  for (const entries of [SENTENCE_ENTRIES, VOCAB_ENTRIES]) {
    assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
    assert.equal(new Set(entries.map((entry) => entry.text)).size, entries.length);
  }
});

test('model-reviewed corpus entries retain their COENG DA spelling', () => {
  const entries = new Map(
    [...SENTENCE_ENTRIES, ...VOCAB_ENTRIES].map(({ id, text }) => [id, text]),
  );
  for (const [id, expected] of reviewedCoengDaEntries) {
    assert.equal(entries.get(id), expected, id);
  }
});

test('curated visible practice categories contain at least 20 unique words', () => {
  for (const category of visibleCategories) {
    const words = KHMER_VOCAB[category] ?? [];
    assert.ok(words.length >= 20, `${category} should contain at least 20 words`);
    assert.equal(new Set(words).size, words.length, `${category} should not contain duplicates`);
  }
});

test('practice generation reshuffles without adjacent duplicate words', () => {
  for (const category of visibleCategories) {
    const words = getVocabWords(50, category);
    assert.equal(words.length, 50);
    for (let index = 1; index < words.length; index++) {
      assert.notEqual(words[index], words[index - 1], `${category} repeated ${words[index]}`);
    }
  }
});

test('timed mode supplies a non-exhaustible 2,000-grapheme target', async () => {
  const text = await getInitialText('time', {
    lengthOption: 50,
    practiceWordCount: 25,
    practiceCategory: 'all',
  });
  assert.equal(segmentKhmerTargetText(text).length, 2000);
});

test('length mode still returns exact v2 grapheme counts', async () => {
  for (const lengthOption of [25, 50, 100, 200] as const) {
    const text = await getInitialText('length', {
      lengthOption,
      practiceWordCount: 25,
      practiceCategory: 'all',
    });
    assert.equal(segmentKhmerTargetText(text).length, lengthOption);
  }
});

test('all curated text is canonical, valid, and typeable with the NiDA map', () => {
  const content = [
    ...Object.values(sampleTexts).flat(),
    ...Object.values(KHMER_VOCAB).flat(),
  ];

  for (const text of content) {
    assert.equal(normalizeKhmerTargetText(text), text, `Non-canonical text: ${text}`);
    for (const grapheme of segmentKhmerTargetText(text)) {
      assert.equal(
        /^[\u17B4-\u17D3\u17DD]/u.test(grapheme),
        false,
        `Orphan Khmer mark in ${text}`,
      );
    }
    for (const grapheme of segmentKhmerTargetText(text)) {
      const isAllowedBoundary = grapheme === ' ' || grapheme === '\u200B';
      assert.ok(
        isAllowedBoundary || decomposeCluster(grapheme).length > 0,
        `No NiDA plan for ${JSON.stringify(grapheme)} in ${text}`,
      );
    }
  }
});
