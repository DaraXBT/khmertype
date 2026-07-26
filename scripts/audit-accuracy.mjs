import assert from 'node:assert/strict';
import test from 'node:test';
import {
  segmentKhmerTargetText,
  segmentKhmerText,
  compareKhmerInput,
} from '../lib/khmer-segmenter.ts';
import {
  computeStats,
  nextGpmSample,
  INITIAL_GPM_SAMPLE_STATE,
} from '../lib/typing-metrics.ts';
import { isTestComplete } from '../lib/typing-engine.ts';
import { getTextByGraphemeCount, sampleTexts } from '../lib/sample-texts.ts';
import { VOCAB_ENTRIES } from '../lib/khmer-vocabulary.ts';

test('grapheme count round-trip is stable', () => {
  for (const count of [25, 50, 100, 200]) {
    for (let i = 0; i < 8; i++) {
      const text = getTextByGraphemeCount(count);
      const segs = segmentKhmerTargetText(text);
      assert.equal(
        segs.length,
        count,
        `Expected ${count} graphemes, got ${segs.length} for: ${text.slice(0, 50)}`,
      );
    }
  }
});

test('re-segmenting joined text preserves graphemes', () => {
  const allTexts = Object.values(sampleTexts).flat();
  for (const text of allTexts) {
    const segs = segmentKhmerTargetText(text);
    const rejoined = segs.join('');
    const resegs = segmentKhmerTargetText(rejoined);
    assert.deepEqual(
      segs,
      resegs,
      `Re-segment mismatch for: ${text.slice(0, 40)}`,
    );
  }
});

test('perfect input yields 100% accuracy', () => {
  const allTexts = Object.values(sampleTexts).flat();
  for (const text of allTexts) {
    const target = segmentKhmerTargetText(text);
    const input = segmentKhmerText(text);
    const stats = computeStats(compareKhmerInput(target, input), 60000, [40]);
    assert.equal(stats.accuracy, 100, `Perfect text not 100%: ${text.slice(0, 30)}`);
  }
});

test('Unicode graphemes keep conjuncts together and split final consonants', () => {
  const cases = [
    ['ខ្ញុំ', ['ខ្ញុំ']],
    ['ញ៉ាំ', ['ញ៉ាំ']],
    ['ក្មេង', ['ក្មេ', 'ង']],
    ['ទឹក', ['ទឹ', 'ក']],
    ['ព្រិល', ['ព្រិ', 'ល']],
    ['ល្ងាច', ['ល្ងា', 'ច']],
  ];
  for (const [word, expected] of cases) {
    assert.deepEqual(segmentKhmerText(word), expected, word);
  }
});

test('Khmer words segment by UAX #29 without orphan vowels', () => {
  const cases = [
    ['សួស្តី', ['សួ', 'ស្តី']],
    ['គ្រួសារ', ['គ្រួ', 'សា', 'រ']],
    ['អាកាស', ['អា', 'កា', 'ស']],
    ['រថភ្លើង', ['រ', 'ថ', 'ភ្លើ', 'ង']],
  ];
  for (const [word, expected] of cases) {
    assert.deepEqual(segmentKhmerText(word), expected, word);
  }
});

test('segments never contain a lone dependent vowel sign', () => {
  const allTexts = Object.values(sampleTexts).flat();
  const vowelOnly = /^[឴-៑៓៝]+$/u;
  for (const text of [...allTexts, 'គ្រួសារ', 'អាកាស', 'សួស្តី']) {
    for (const seg of segmentKhmerTargetText(text)) {
      assert.equal(
        vowelOnly.test(seg),
        false,
        `Orphan vowel segment "${seg}" in: ${text.slice(0, 30)}`,
      );
    }
  }
});

test('extra graphemes reduce accuracy (spaces count as graphemes)', () => {
  const target = segmentKhmerText('ក ខ');
  const input = segmentKhmerText('ក ខ គ');
  const stats = computeStats(compareKhmerInput(target, input), 10000, []);
  assert.equal(stats.accuracy, 60);
  assert.equal(stats.mistakes, 2);
});

test('live stats exclude pending graphemes from denominator', () => {
  const target = segmentKhmerText('ខ្ញុំ សួស្តី');
  const input = segmentKhmerText('ខ្ញុំ ស');
  const comps = compareKhmerInput(target, input);
  const stats = computeStats(comps, 60000, []);

  assert.equal(stats.correctGraphemes, 2);
  assert.equal(stats.totalGraphemes, 2);
  assert.equal(stats.accuracy, 100);
});

test('finalized length/practice stats count pending and typing as missed', () => {
  const target = segmentKhmerText('ក ខ គ');
  const input = segmentKhmerText('ក');
  const comps = compareKhmerInput(target, input);
  const stats = computeStats(comps, 10000, [], {
    finalized: true,
    countPendingAsMissed: true,
  });
  assert.equal(stats.accuracy, 20);
  assert.equal(stats.correctGraphemes, 1);
  assert.equal(stats.totalGraphemes, 5);
});

test('finalized time mode keeps pending out of accuracy denominator', () => {
  const target = segmentKhmerText('ក ខ គ');
  const input = segmentKhmerText('ក');
  const stats = computeStats(compareKhmerInput(target, input), 10000, [], {
    finalized: true,
    countPendingAsMissed: false,
  });
  assert.equal(stats.accuracy, 100);
  assert.equal(stats.correctGraphemes, 1);
  assert.equal(stats.totalGraphemes, 1);
});

test('incorrect input is scored against matching index', () => {
  const target = segmentKhmerText('ក ខ');
  const wrong = segmentKhmerText('គ ខ');
  const fixed = segmentKhmerText('ក ខ');
  const wrongStats = computeStats(compareKhmerInput(target, wrong), 10000, []);
  const fixedStats = computeStats(compareKhmerInput(target, fixed), 10000, []);
  assert.equal(wrongStats.accuracy, 66.7);
  assert.equal(fixedStats.accuracy, 100);
});

test('finalized early finish counts in-progress cluster as incorrect', () => {
  const target = segmentKhmerText('ខ្ញុំ');
  const input = segmentKhmerText('ខ្ញ');
  const comps = compareKhmerInput(target, input);
  assert.equal(comps[0].status, 'typing');

  const live = computeStats(comps, 10000, []);
  assert.equal(live.totalGraphemes, 0);
  assert.equal(live.accuracy, 100);

  const final = computeStats(comps, 10000, [], { finalized: true, countPendingAsMissed: true });
  assert.equal(final.totalGraphemes, 1);
  assert.equal(final.accuracy, 0);
  assert.equal(final.mistakes, 1);
});

// --- metrics v3 completion-predicate invariants ---

function allCorpusTexts() {
  const sentences = Object.values(sampleTexts).flat();
  const words = VOCAB_ENTRIES.map((entry) => entry.text);
  return [...sentences, ...words];
}

test('perfect typing always completes, corpus-wide', () => {
  for (const text of allCorpusTexts()) {
    const target = segmentKhmerTargetText(text);
    const comps = compareKhmerInput(target, segmentKhmerText(text));
    assert.equal(
      isTestComplete(target.length, comps),
      true,
      `Perfect input did not complete: ${text.slice(0, 40)}`,
    );
  }
});

test('an in-progress final cluster never completes, corpus-wide', () => {
  // The old count-based predicate ended the test on the first codepoint of
  // the final cluster for every text whose last grapheme is multi-codepoint —
  // 55% of the practice vocabulary.
  for (const text of allCorpusTexts()) {
    const target = segmentKhmerTargetText(text);
    const finalCluster = target[target.length - 1];
    const prefixBase = target.slice(0, -1).join('');
    const finalCodepoints = Array.from(finalCluster);
    for (let i = 1; i < finalCodepoints.length; i++) {
      const input = prefixBase + finalCodepoints.slice(0, i).join('');
      const comps = compareKhmerInput(target, segmentKhmerText(input));
      assert.equal(
        isTestComplete(target.length, comps),
        false,
        `Completed early at codepoint ${i}/${finalCodepoints.length} of ` +
          `final cluster "${finalCluster}" in: ${text.slice(0, 40)}`,
      );
    }
  }
});

test('completion of perfect input implies flawless finalized stats', () => {
  for (const text of allCorpusTexts()) {
    const target = segmentKhmerTargetText(text);
    const comps = compareKhmerInput(target, segmentKhmerText(text));
    assert.equal(isTestComplete(target.length, comps), true);
    const stats = computeStats(comps, 60000, [40], {
      finalized: true,
      countPendingAsMissed: true,
    });
    assert.equal(stats.accuracy, 100, `Finalized accuracy < 100: ${text.slice(0, 40)}`);
    assert.equal(stats.mistakes, 0, `Finalized mistakes > 0: ${text.slice(0, 40)}`);
  }
});

test('GPM sampling never emits a negative or non-finite sample (fuzz)', () => {
  // Deterministic LCG so failures reproduce.
  let seed = 42;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

  for (let run = 0; run < 200; run++) {
    let state = INITIAL_GPM_SAMPLE_STATE;
    let elapsed = 0;
    let correct = 0;
    for (let tick = 0; tick < 100; tick++) {
      // Ticks jump anywhere from a normal 100ms to a 15s throttled-tab gap.
      elapsed += 100 + Math.floor(rand() * 15000);
      // Correct count random-walks: typing bursts and heavy backspacing.
      correct = Math.max(0, correct + Math.floor(rand() * 21) - 8);
      const result = nextGpmSample(elapsed, correct, state);
      if (result.sampled) {
        assert.ok(
          Number.isFinite(result.windowGpm) && result.windowGpm >= 0,
          `Bad sample ${result.windowGpm} at elapsed=${elapsed} correct=${correct}`,
        );
        state = result.state;
      }
    }
  }
});
