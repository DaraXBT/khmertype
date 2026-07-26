import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateGPM,
  calculateWPM,
  calculateAccuracy,
  calculateConsistency,
  computeStats,
  nextGpmSample,
  INITIAL_GPM_SAMPLE_STATE,
  GPM_SAMPLE_WINDOW_MS,
} from './typing-metrics.ts';
import type { GraphemeComparison } from '../types/typing.ts';

test('calculateGPM returns 0 for zero duration', () => {
  assert.equal(calculateGPM(10, 0), 0);
});

test('calculateGPM computes graphemes per minute', () => {
  assert.equal(calculateGPM(30, 60000), 30);
});

test('calculateWPM derives from GPM', () => {
  assert.equal(calculateWPM(50), 10);
});

test('calculateAccuracy returns 100 for empty input', () => {
  assert.equal(calculateAccuracy(0, 0), 100);
});

test('calculateConsistency returns 100 with fewer than 2 samples', () => {
  assert.equal(calculateConsistency([40]), 100);
  assert.equal(calculateConsistency([]), 100);
});

test('computeStats aggregates comparison statuses', () => {
  const comparisons: GraphemeComparison[] = [
    { target: 'ក', typed: 'ក', status: 'correct' },
    { target: 'ខ', typed: 'គ', status: 'incorrect' },
    { target: '', typed: 'អ', status: 'extra' },
  ];

  const stats = computeStats(comparisons, 60000, [20, 22]);
  assert.equal(stats.correctGraphemes, 1);
  assert.equal(stats.incorrectGraphemes, 1);
  assert.equal(stats.extraGraphemes, 1);
  assert.equal(stats.mistakes, 2);
  assert.equal(stats.gpm, 1);
});

test('computeStats finalized folds typing into incorrect', () => {
  const comparisons: GraphemeComparison[] = [
    { target: 'ខ្ញុំ', typed: 'ខ្ញ', status: 'typing' },
  ];
  const live = computeStats(comparisons, 10000, []);
  const final = computeStats(comparisons, 10000, [], { finalized: true });

  assert.equal(live.totalGraphemes, 0);
  assert.equal(live.accuracy, 100);
  assert.equal(final.totalGraphemes, 1);
  assert.equal(final.accuracy, 0);
});

test('computeStats countPendingAsMissed adds pending to incorrect when finalized', () => {
  const comparisons: GraphemeComparison[] = [
    { target: 'ក', typed: 'ក', status: 'correct' },
    { target: 'ខ', typed: null, status: 'pending' },
  ];
  const stats = computeStats(comparisons, 10000, [], {
    finalized: true,
    countPendingAsMissed: true,
  });
  assert.equal(stats.correctGraphemes, 1);
  assert.equal(stats.incorrectGraphemes, 1);
  assert.equal(stats.accuracy, 50);
});


test('nextGpmSample does NOT emit a spurious sample at the start of window 0', () => {
  // Regression: previously a ~0 GPM sample was recorded at t≈100ms, dragging
  // down consistency. With the corrected boundary, no sample is emitted until
  // the first window has fully elapsed.
  const early = nextGpmSample(100, 0, INITIAL_GPM_SAMPLE_STATE);
  assert.equal(early.sampled, false);
  assert.deepEqual(early.state, INITIAL_GPM_SAMPLE_STATE);

  const stillEarly = nextGpmSample(GPM_SAMPLE_WINDOW_MS - 1, 12, INITIAL_GPM_SAMPLE_STATE);
  assert.equal(stillEarly.sampled, false);
});

test('nextGpmSample emits the first sample once window 0 completes', () => {
  // 10 correct graphemes over one 5s window => 10 * 60000 / 5000 = 120 GPM.
  const result = nextGpmSample(GPM_SAMPLE_WINDOW_MS, 10, INITIAL_GPM_SAMPLE_STATE);
  assert.equal(result.sampled, true);
  assert.equal(result.windowGpm, 120);
  assert.equal(result.state.lastWindowIndex, 1);
  assert.equal(result.state.lastWindowCorrect, 10);
});

test('nextGpmSample does not re-sample within the same window', () => {
  const first = nextGpmSample(GPM_SAMPLE_WINDOW_MS, 10, INITIAL_GPM_SAMPLE_STATE);
  const again = nextGpmSample(GPM_SAMPLE_WINDOW_MS + 200, 14, first.state);
  assert.equal(again.sampled, false);
  // State is unchanged so the accrued graphemes count toward the next window.
  assert.deepEqual(again.state, first.state);
});

test('nextGpmSample measures only the graphemes typed during each window', () => {
  const first = nextGpmSample(GPM_SAMPLE_WINDOW_MS, 10, INITIAL_GPM_SAMPLE_STATE);
  // Second window: 15 total correct => 5 typed this window => 5*60000/5000 = 60.
  const second = nextGpmSample(2 * GPM_SAMPLE_WINDOW_MS, 15, first.state);
  assert.equal(second.sampled, true);
  assert.equal(second.windowGpm, 60);
  assert.equal(second.state.lastWindowCorrect, 15);
});

test('a full session of samples contains no leading zero artifact', () => {
  // Simulate 100ms ticks across a 12s session, accruing ~1 correct every 250ms.
  const samples: number[] = [];
  let state = INITIAL_GPM_SAMPLE_STATE;
  for (let elapsed = 100; elapsed <= 12000; elapsed += 100) {
    const correct = Math.floor(elapsed / 250);
    const r = nextGpmSample(elapsed, correct, state);
    if (r.sampled) {
      samples.push(r.windowGpm);
      state = r.state;
    }
  }
  // Windows 0 and 1 complete within 12s => exactly 2 samples, both non-zero.
  assert.equal(samples.length, 2);
  assert.ok(samples.every((s) => s > 0), `expected all samples > 0, got ${samples}`);
});
