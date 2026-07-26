import assert from 'node:assert/strict';
import test from 'node:test';
import type { GraphemeComparison } from '@/types/typing';
import {
  compareKhmerInput,
  segmentKhmerTargetText,
  segmentKhmerText,
} from './khmer-segmenter.ts';
import {
  isTestComplete,
  nextLatinStreak,
  LATIN_STREAK_ALERT_THRESHOLD,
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

// --- isTestComplete (metrics v3 completion predicate) ---

function completionFor(target: string, input: string): boolean {
  const targetGraphemes = segmentKhmerTargetText(target);
  const comparisons = compareKhmerInput(targetGraphemes, segmentKhmerText(input));
  return isTestComplete(targetGraphemes.length, comparisons);
}

test('isTestComplete waits for the final multi-codepoint cluster to be fully typed', () => {
  // A partially-typed final cluster segments to the same grapheme count as the
  // completed one; the old count-based predicate ended the test here.
  assert.equal(completionFor('ក ស្តាំ', 'ក ស'), false);
  assert.equal(completionFor('ក ស្តាំ', 'ក ស្តាំ'), true);
  assert.equal(completionFor('ខ្ញុំ', 'ខ្ញ'), false);
  assert.equal(completionFor('ខ្ញុំ', 'ខ្ញុំ'), true);
  assert.equal(completionFor('ស្តាំ', 'ស'), false);
});

test('isTestComplete completes on a committed incorrect final cluster', () => {
  assert.equal(completionFor('កខ', 'កគ'), true);
});

test('isTestComplete completes after a cluster-splitting typo fills the final slot', () => {
  // Dropping the COENG splits one cluster into two; the final target index is
  // then a committed incorrect and the test ends normally.
  assert.equal(completionFor('ក ស្តាំ', 'ក សតាំ'), true);
});

test('isTestComplete never fires when a cluster merge starves the target length', () => {
  // An extra COENG merges two target clusters into one typed cluster, so the
  // last target index stays pending; the manual Finish action is the exit.
  assert.equal(completionFor('កម', 'ក្ម'), false);
  assert.equal(completionFor('កម ខ', 'ក្ម ខ'), false);
});

test('isTestComplete handles empty boundaries', () => {
  assert.equal(completionFor('', ''), false);
  assert.equal(completionFor('កខ', ''), false);
  assert.equal(isTestComplete(0, []), false);
});

test('resolveFinalDurationMs clamps a negative wall-clock span to zero', () => {
  assert.equal(resolveFinalDurationMs('length', 0, 2000, 1000, 42), 0);
});

// --- wrong-keyboard-layout detection ---

test('nextLatinStreak counts consecutive Latin letters', () => {
  let streak = 0;
  for (const key of ['h', 'e', 'l']) {
    streak = nextLatinStreak(key, false, streak);
  }
  assert.equal(streak, 3);
  assert.ok(streak >= LATIN_STREAK_ALERT_THRESHOLD);
});

test('nextLatinStreak resets on any Khmer key, including NiDA chords and ZWSP', () => {
  assert.equal(nextLatinStreak('ក', false, 5), 0);
  assert.equal(nextLatinStreak('ាំ', false, 5), 0); // Shift+A chord, 2 codepoints
  assert.equal(nextLatinStreak('​', false, 5), 0); // NiDA plain Space
  assert.equal(nextLatinStreak('៛', false, 5), 0);
});

test('nextLatinStreak ignores shared and non-printable keys', () => {
  assert.equal(nextLatinStreak(' ', false, 2), 2);
  assert.equal(nextLatinStreak('1', false, 2), 2);
  assert.equal(nextLatinStreak('Backspace', false, 2), 2);
  assert.equal(nextLatinStreak('Process', false, 2), 2);
  assert.equal(nextLatinStreak('Shift', false, 2), 2);
});

test('nextLatinStreak ignores shortcut chords', () => {
  assert.equal(nextLatinStreak('k', true, 0), 0); // Ctrl/Cmd+K
  assert.equal(nextLatinStreak('a', true, 2), 2); // Ctrl+A select-all
});
