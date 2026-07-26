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