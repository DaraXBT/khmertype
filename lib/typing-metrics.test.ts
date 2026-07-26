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

test('computeStats leaves an in-progress cluster unscored at the time-mode buzzer', () => {
  const comparisons: GraphemeComparison[] = [
    { target: 'ខ្ញុំ', typed: 'ខ្ញ', status: 'typing' },
  ];
  const live = computeStats(comparisons, 10000, []);
  const final = computeStats(comparisons, 10000, [], { finalized: true });

  assert.equal(live.totalGraphemes, 0);
  assert.equal(live.accuracy, 100);
  // Mid-composition at the buzzer is no more a mistake than untyped text;
  // with nothing attempted the finalized run scores 0, not 100.
  assert.equal(final.totalGraphemes, 0);
  assert.equal(final.accuracy, 0);
});

test('computeStats counts an in-progress cluster as missed on an early finish', () => {
  const comparisons: GraphemeComparison[] = [
    { target: 'ក', typed: 'ក', status: 'correct' },
    { target: 'ខ្ញុំ', typed: 'ខ្ញ', status: 'typing' },
  ];
  const final = computeStats(comparisons, 10000, [], {
    finalized: true,
    countPendingAsMissed: true,
  });

  assert.equal(final.correctGraphemes, 1);
  assert.equal(final.incorrectGraphemes, 1);
  assert.equal(final.accuracy, 50);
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

// --- metrics v3 guards ---

test('nextGpmSample averages over skipped windows instead of inflating', () => {
  // A hidden tab throttles the 100ms tick; three windows elapse before the
  // next tick. 30 correct over 15s is 120 GPM, not 360.
  const result = nextGpmSample(3 * GPM_SAMPLE_WINDOW_MS, 30, INITIAL_GPM_SAMPLE_STATE);
  assert.equal(result.sampled, true);
  assert.equal(result.windowGpm, 120);
  assert.equal(result.state.lastWindowIndex, 3);
  assert.equal(result.state.lastWindowCorrect, 30);
});

test('nextGpmSample clamps a shrinking correct count to a zero sample', () => {
  const first = nextGpmSample(GPM_SAMPLE_WINDOW_MS, 10, INITIAL_GPM_SAMPLE_STATE);
  assert.equal(first.sampled, true);
  // Backspacing dropped the correct count below the baseline.
  const second = nextGpmSample(2 * GPM_SAMPLE_WINDOW_MS, 4, first.state);
  assert.equal(second.sampled, true);
  assert.equal(second.windowGpm, 0);
  // The unclamped count becomes the next baseline so recovery is measured
  // from the reduced position.
  assert.equal(second.state.lastWindowCorrect, 4);
});

test('calculateConsistency returns 0 for zero or negative means', () => {
  assert.equal(calculateConsistency([0, 0]), 0);
  assert.equal(calculateConsistency([0, 0, 0]), 0);
  assert.equal(calculateConsistency([-5, 5]), 0);
  assert.equal(calculateConsistency([-120, -12]), 0);
});

test('calculateGPM rejects sub-millisecond, negative, and non-finite durations', () => {
  assert.equal(calculateGPM(10, -5), 0);
  assert.equal(calculateGPM(3, 0.4), 0);
  assert.equal(calculateGPM(10, Number.NaN), 0);
  assert.equal(calculateGPM(10, Number.POSITIVE_INFINITY), 0);
});

test('computeStats scores a finalized run with nothing attempted as 0% accurate', () => {
  const comparisons: GraphemeComparison[] = [
    { target: 'ក', typed: null, status: 'pending' },
    { target: 'ខ', typed: null, status: 'pending' },
  ];
  const live = computeStats(comparisons, 60000, []);
  const final = computeStats(comparisons, 60000, [], { finalized: true });
  assert.equal(live.accuracy, 100);
  assert.equal(final.accuracy, 0);
  assert.equal(final.gpm, 0);
});
