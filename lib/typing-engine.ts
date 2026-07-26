import type { GraphemeComparison, TestMode } from '@/types/typing';
import type { GraphemeReplayEntry } from '@/types/results';
import type { StopOnError } from '@/types/settings';

export const REPLAY_MAX_ENTRIES = 500;

/**
 * Resolve the duration (ms) to use when finalizing a test.
 *
 * In `time` mode the denominator is known exactly (the configured limit), so we
 * return it directly rather than the wall-clock `endTime - startTime`. The timer
 * only checks the limit every ~100ms, so the measured elapsed time overshoots
 * by an interval's worth of jitter; using it would systematically under-report
 * GPM/WPM and add run-to-run noise. For all other modes we use the measured
 * span, falling back to `fallbackMs` when timestamps are unavailable.
 */
export function resolveFinalDurationMs(
  mode: TestMode,
  timeLimitMs: number,
  startTime: number | null,
  endTime: number | null,
  fallbackMs: number,
): number {
  if (mode === 'time') return timeLimitMs;
  if (startTime !== null && endTime !== null) return Math.max(0, endTime - startTime);
  return fallbackMs;
}

/**
 * Whether a non-time test has been brought to its natural end.
 *
 * The test completes only when the comparison at the *last target index* is
 * committed — `'correct'` or `'incorrect'`. Raw grapheme counts must not be
 * used: a partially-typed final cluster segments to the same count as the
 * finished one (ending the test on its first codepoint), and a
 * cluster-splitting typo inflates the count past the target. `'typing'` means
 * the final cluster is still being composed; `'pending'` means input never
 * reached it (e.g. a cluster-merging typo) — the manual Finish action is the
 * escape hatch for that case.
 */
export function isTestComplete(
  targetLength: number,
  comparisons: GraphemeComparison[],
): boolean {
  if (targetLength === 0) return false;
  const last = comparisons[targetLength - 1];
  return last !== undefined && (last.status === 'correct' || last.status === 'incorrect');
}

/** Consecutive Latin letter keys before the wrong-layout alert appears. */
export const LATIN_STREAK_ALERT_THRESHOLD = 3;

/** Any all-Khmer key value, incl. multi-codepoint NiDA chords (e.g. Shift+A → ាំ) and ZWSP. */
const KHMER_KEY = /^[\u1780-\u17FF\u19E0-\u19FF\u200B]+$/;
const LATIN_LETTER_KEY = /^[A-Za-z]$/;

/**
 * Consecutive Latin letter keys before the full help dialog opens. A user this
 * deep into a Latin streak is not mid-slip — they likely don't have a Khmer
 * layout installed or don't know how to switch, and need instructions.
 */
export const LATIN_STREAK_HELP_THRESHOLD = 10;

/** Whether a KeyboardEvent.key value came from a Khmer layout. */
export function isKhmerKey(key: string): boolean {
  return KHMER_KEY.test(key);
}

/**
 * Track how many Latin letters the user has pressed in a row so the app can
 * warn about a non-Khmer keyboard layout. This must be fed from `keydown`
 * (`event.key` reflects the active OS layout), NOT from accepted input:
 * strict mode and stop-on-error reject wrong-layout keystrokes before they
 * reach the input value, which previously meant no feedback at all.
 *
 * Khmer keys reset the streak; Latin letters extend it; everything else
 * (space, digits, Backspace, IME 'Process', shortcuts with Ctrl/Meta/Alt)
 * leaves it unchanged so shared keys never mask or trigger the alert.
 */
export function nextLatinStreak(
  key: string,
  hasNonShiftModifier: boolean,
  streak: number,
): number {
  if (hasNonShiftModifier) return streak;
  if (KHMER_KEY.test(key)) return 0;
  if (LATIN_LETTER_KEY.test(key)) return streak + 1;
  return streak;
}

export function countMistakes(comparisons: GraphemeComparison[]): number {
  return comparisons.filter((c) => c.status === 'incorrect' || c.status === 'extra').length;
}

export function shouldRejectStopOnError(
  stopOnError: StopOnError,
  prevComparisons: GraphemeComparison[],
  nextComparisons: GraphemeComparison[],
): boolean {
  if (stopOnError !== 'letter') return false;
  return countMistakes(nextComparisons) > countMistakes(prevComparisons);
}

export function buildReplayFromComparisons(
  comparisons: GraphemeComparison[],
): GraphemeReplayEntry[] {
  return comparisons.slice(0, REPLAY_MAX_ENTRIES).map((c) => ({
    target: c.target,
    typed: c.typed,
    status: c.status,
  }));
}

export function computePaceIndex(
  elapsedMs: number,
  gpmSamples: number[],
  correctCount: number,
  totalGraphemes: number,
): number {
  if (elapsedMs <= 0 || totalGraphemes <= 0) return 0;

  const rollingGpm = gpmSamples.length > 0
    ? gpmSamples[gpmSamples.length - 1]
    : correctCount > 0
      ? Math.round((correctCount * 60000) / elapsedMs)
      : 60;

  const gpm = rollingGpm > 0 ? rollingGpm : 60;
  const expected = Math.floor((elapsedMs / 60000) * gpm);
  return Math.min(expected, totalGraphemes);
}