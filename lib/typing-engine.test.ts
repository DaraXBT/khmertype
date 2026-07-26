import assert from 'node:assert/strict';
import test from 'node:test';
import type { GraphemeComparison } from '@/types/typing';
import {
  buildReplayFromComparisons,
  computePaceIndex,
  countMistakes,
  shouldRejectStopOnError,
  resolveFinalDurationMs,
  REPLAY_MAX_ENTRIES,
} from './typing-engine.ts';

function comp(
  target: string,
  status: GraphemeComparison['status'],
  typed: string | null = null,
): GraphemeComparison {
  return { target, typed, status };
}

test('countMistakes counts incorrect and extra graphemes', () => {
  const comparisons = [
    comp('ក', 'correct'),
    comp('ា', 'incorrect'),
    comp(' ', 'extra', 'x'),
  ];
  assert.equal(countMistakes(comparisons), 2);
});

test('shouldRejectStopOnError blocks new mistakes when letter mode is on', () => {
  const prev = [comp('ក', 'correct'), comp('ា', 'pending')];
  const next = [comp('ក', 'correct'), comp('ា', 'incorrect', 'អ')];
  assert.equal(shouldRejectStopOnError('letter', prev, next), true);
  assert.equal(shouldRejectStopOnError('off', prev, next), false);
});

test('buildReplayFromComparisons caps replay length', () => {
  const comparisons = Array.from({ length: REPLAY_MAX_ENTRIES + 10 }, (_, i) =>
    comp(String(i), 'pending'),
  );
  const replay = buildReplayFromComparisons(comparisons);
  assert.equal(replay.length, REPLAY_MAX_ENTRIES);
  assert.equal(replay[0].target, '0');
});

test('computePaceIndex returns bounded index from elapsed time', () => {
  const index = computePaceIndex(30000, [120], 60, 200);
  assert.ok(index >= 0);
  assert.ok(index <= 200);
});


test('resolveFinalDurationMs uses the exact configured limit in time mode', () => {
  // Regression: time-mode finalization must ignore wall-clock overshoot
  // (timer only checks the limit every ~100ms) and use the exact limit.
  const overshoot = resolveFinalDurationMs('time', 60000, 1000, 1000 + 60137, 60137);
  assert.equal(overshoot, 60000);
});

test('resolveFinalDurationMs uses measured span for non-time modes', () => {
  assert.equal(resolveFinalDurationMs('length', 0, 1000, 1000 + 8421, 9999), 8421);
  assert.equal(resolveFinalDurationMs('practice', 0, 500, 500 + 3000, 9999), 3000);
});

test('resolveFinalDurationMs falls back when timestamps are missing', () => {
  assert.equal(resolveFinalDurationMs('length', 0, null, 1234, 4242), 4242);
  assert.equal(resolveFinalDurationMs('custom', 0, 1000, null, 4242), 4242);
});
