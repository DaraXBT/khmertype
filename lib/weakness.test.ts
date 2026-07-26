import assert from 'node:assert/strict';
import test from 'node:test';
import type { SavedResult, GraphemeReplayEntry } from '@/types/results';
import { segmentKhmerTargetText } from './khmer-segmenter.ts';
import {
  aggregateWeakClusters,
  buildWeakPracticeText,
  buildWeakPracticeWords,
  WEAKNESS_MAX_CLUSTERS,
} from './weakness.ts';

const STATS = {
  gpm: 40, wpm: 8, accuracy: 90, consistency: 80, duration: 30000,
  correctGraphemes: 20, incorrectGraphemes: 2, extraGraphemes: 0,
  totalGraphemes: 22, mistakes: 2,
};

let nextId = 0;
function makeResult(
  replay: GraphemeReplayEntry[],
  overrides: Partial<SavedResult> = {},
): SavedResult {
  nextId += 1;
  return {
    id: `r${nextId}`,
    timestamp: 1752000000000 + nextId,
    metricsVersion: 3,
    stats: STATS,
    mode: 'practice',
    textSnippet: '',
    replay,
    ...overrides,
  };
}

function entry(
  target: string,
  status: GraphemeReplayEntry['status'],
): GraphemeReplayEntry {
  return { target, typed: status === 'correct' ? target : 'x', status };
}

/** Deterministic LCG so drill sampling is reproducible in tests. */
function lcg(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

test('aggregateWeakClusters ranks clusters by miss rate with an attempts floor', () => {
  const replay = [
    // ដៃ: 3 misses / 5 attempts = 0.6
    entry('ដៃ', 'incorrect'), entry('ដៃ', 'incorrect'), entry('ដៃ', 'incorrect'),
    entry('ដៃ', 'correct'), entry('ដៃ', 'correct'),
    // ក: 1 miss / 5 attempts = 0.2
    entry('ក', 'incorrect'), entry('ក', 'correct'), entry('ក', 'correct'),
    entry('ក', 'correct'), entry('ក', 'correct'),
    // ខ: 1 miss / 2 attempts — below the attempts floor, excluded
    entry('ខ', 'incorrect'), entry('ខ', 'correct'),
    // ង: 0 misses / 5 attempts — not weak
    entry('ង', 'correct'), entry('ង', 'correct'), entry('ង', 'correct'),
    entry('ង', 'correct'), entry('ង', 'correct'),
  ];
  const weak = aggregateWeakClusters([makeResult(replay)]);

  assert.deepEqual(weak.map((w) => w.cluster), ['ដៃ', 'ក']);
  assert.equal(weak[0].attempts, 5);
  assert.equal(weak[0].misses, 3);
  assert.ok(Math.abs(weak[0].missRate - 0.6) < 1e-9);
});

test('aggregateWeakClusters ignores spaces, ZWSP, and uncommitted statuses', () => {
  const replay = [
    entry(' ', 'incorrect'), entry(' ', 'incorrect'),
    entry(' ', 'incorrect'), entry(' ', 'incorrect'),
    entry('​', 'incorrect'), entry('​', 'incorrect'),
    entry('​', 'incorrect'), entry('​', 'incorrect'),
    entry('ដៃ', 'pending'), entry('ដៃ', 'typing'),
    { target: '', typed: 'ស', status: 'extra' as const },
  ];
  assert.deepEqual(aggregateWeakClusters([makeResult(replay)]), []);
});

test('aggregateWeakClusters only reads v3 results within the window', () => {
  const missed = [
    entry('ដៃ', 'incorrect'), entry('ដៃ', 'incorrect'),
    entry('ដៃ', 'incorrect'), entry('ដៃ', 'incorrect'),
  ];
  // Legacy result with heavy misses must not count.
  const legacy = makeResult(missed, { metricsVersion: 1 });
  assert.deepEqual(aggregateWeakClusters([legacy]), []);

  // A result beyond the window must not count (window = 1 here).
  const clean = makeResult([entry('ក', 'correct')]);
  const old = makeResult(missed);
  assert.deepEqual(aggregateWeakClusters([clean, old], { resultWindow: 1 }), []);
});

test('aggregateWeakClusters caps the list at the configured limit', () => {
  const replay: GraphemeReplayEntry[] = [];
  const clusters = ['ក', 'ខ', 'គ', 'ឃ', 'ង', 'ច', 'ឆ', 'ជ', 'ឈ', 'ញ', 'ដ', 'ឋ'];
  for (const cluster of clusters) {
    for (let i = 0; i < 4; i++) replay.push(entry(cluster, 'incorrect'));
  }
  const weak = aggregateWeakClusters([makeResult(replay)]);
  assert.equal(weak.length, WEAKNESS_MAX_CLUSTERS);
});

test('buildWeakPracticeWords drills words containing the weak clusters', () => {
  // ដៃ appears in several vocabulary words (ដៃ, កែងដៃ, ម្រាមដៃ, ខ្មៅដៃ).
  const replay = [
    entry('ដៃ', 'incorrect'), entry('ដៃ', 'incorrect'),
    entry('ដៃ', 'incorrect'), entry('ដៃ', 'correct'),
  ];
  const words = buildWeakPracticeWords(10, [makeResult(replay)], lcg(7));

  assert.ok(words);
  assert.equal(words.length, 10);
  for (const word of words) {
    const clusters = segmentKhmerTargetText(word);
    assert.ok(
      clusters.includes('ដៃ'),
      `drill word ${word} should contain the weak cluster`,
    );
  }
  for (let i = 1; i < words.length; i++) {
    assert.notEqual(words[i], words[i - 1], 'no immediate repeats');
  }
});

test('buildWeakPracticeText returns null without enough signal', () => {
  // No results at all.
  assert.equal(buildWeakPracticeText(10, []), null);
  // Clean typing: no weak clusters.
  const clean = [
    entry('ក', 'correct'), entry('ក', 'correct'),
    entry('ក', 'correct'), entry('ក', 'correct'),
  ];
  assert.equal(buildWeakPracticeText(10, [makeResult(clean)]), null);
  // A weak cluster that no vocabulary word contains (rare independent vowel).
  const exotic = [
    entry('ឳ', 'incorrect'), entry('ឳ', 'incorrect'),
    entry('ឳ', 'incorrect'), entry('ឳ', 'incorrect'),
  ];
  assert.equal(buildWeakPracticeText(10, [makeResult(exotic)]), null);
});
