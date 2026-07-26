import type { GraphemeComparison, TypingStats } from '@/types/typing';

/** Milliseconds in one minute, used to convert per-ms rates to per-minute. */
export const MS_PER_MINUTE = 60000;
/** Width of a single rolling GPM sampling window, in milliseconds. */
export const GPM_SAMPLE_WINDOW_MS = 5000;
/**
 * Maximum number of rolling GPM samples retained (most recent kept).
 * 24 windows x 5s covers the longest test (120s TimeOption) end to end, so
 * consistency reflects the whole run rather than only its last 50 seconds.
 */
export const MAX_GPM_SAMPLES = 24;
/**
 * Conventional glyphs-per-word divisor used to derive a WPM estimate from GPM.
 * Mirrors the classic "5 chars = 1 word" typing-test convention.
 */
export const GRAPHEMES_PER_WORD = 5;

export interface ComputeStatsOptions {
  /** When true, unresolved typing/pending graphemes count as mistakes. */
  finalized?: boolean;
  /** Count untyped pending graphemes as missed (length/practice early stop). */
  countPendingAsMissed?: boolean;
}

export function calculateGPM(correctGraphemes: number, durationMs: number): number {
  // Sub-millisecond, zero, negative, and non-finite durations are clock
  // anomalies, not measurements; a rate derived from them is meaningless.
  if (!Number.isFinite(durationMs) || durationMs < 1) return 0;
  return Math.round((correctGraphemes * MS_PER_MINUTE) / durationMs);
}

export function calculateWPM(gpm: number): number {
  return Math.round(gpm / GRAPHEMES_PER_WORD);
}

/** Mutable state threaded across rolling GPM sampling ticks. */
export interface GpmSampleState {
  /** Index of the most recently *completed* window that was sampled. */
  lastWindowIndex: number;
  /** Correct-grapheme count captured at the last sample. */
  lastWindowCorrect: number;
}

export interface GpmSampleResult {
  /** Whether a new window boundary was crossed and a sample produced. */
  sampled: boolean;
  /** GPM measured over the window that just completed (0 when not sampled). */
  windowGpm: number;
  /** Next state to carry forward into the following tick. */
  state: GpmSampleState;
}

/**
 * Initial sampling state. `lastWindowIndex` starts at 0 (not -1) so the first
 * sample is only emitted once window 0 (the [0, GPM_SAMPLE_WINDOW_MS) interval)
 * has fully elapsed — i.e. when `elapsedMs >= GPM_SAMPLE_WINDOW_MS`. Starting at
 * -1 caused a spurious ~0 GPM sample at t≈0 that corrupted consistency.
 */
export const INITIAL_GPM_SAMPLE_STATE: GpmSampleState = {
  lastWindowIndex: 0,
  lastWindowCorrect: 0,
};

/**
 * Decide whether the elapsed time has crossed into a new rolling window and,
 * if so, compute the GPM for the window that just completed.
 *
 * A sample represents a *completed* window: it is emitted only when the current
 * window index exceeds the last sampled index, and measures the correct
 * graphemes accrued since the previous sample over one window's duration.
 */
export function nextGpmSample(
  elapsedMs: number,
  currentCorrect: number,
  state: GpmSampleState,
): GpmSampleResult {
  const windowIndex = Math.floor(elapsedMs / GPM_SAMPLE_WINDOW_MS);
  if (!Number.isFinite(elapsedMs) || windowIndex <= state.lastWindowIndex) {
    return { sampled: false, windowGpm: 0, state };
  }
  // Browsers throttle timers in hidden tabs, so several windows may elapse
  // between ticks; average over the true span or the sample inflates by the
  // number of skipped windows. Backspacing can shrink the correct count below
  // the previous baseline — a rate is never negative, but the *unclamped*
  // count still becomes the next baseline so the following window measures
  // from the reduced position.
  const windowsElapsed = windowIndex - state.lastWindowIndex;
  const windowCorrect = Math.max(0, currentCorrect - state.lastWindowCorrect);
  const windowGpm = Math.round(
    (windowCorrect * MS_PER_MINUTE) / (windowsElapsed * GPM_SAMPLE_WINDOW_MS),
  );
  return {
    sampled: true,
    windowGpm,
    state: { lastWindowIndex: windowIndex, lastWindowCorrect: currentCorrect },
  };
}

export function calculateAccuracy(correct: number, total: number): number {
  if (total === 0) return 100;
  return Math.round((correct / total) * 100 * 10) / 10;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function calculateConsistency(gpmSamples: number[]): number {
  if (gpmSamples.length < 2) return 100;
  const mean = gpmSamples.reduce((sum, v) => sum + v, 0) / gpmSamples.length;
  // A zero or negative mean means no sustained typing happened; calling that
  // perfectly consistent would reward idle or corrupted sample sets.
  if (mean <= 0) return 0;
  const variance =
    gpmSamples.reduce((sum, v) => sum + (v - mean) ** 2, 0) / gpmSamples.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.round(clamp(100 - cv * 100, 0, 100));
}

export function computeStats(
  comparisons: GraphemeComparison[],
  durationMs: number,
  gpmSamples: number[],
  options: ComputeStatsOptions = {},
): TypingStats {
  let correctGraphemes = 0;
  let incorrectGraphemes = 0;
  let extraGraphemes = 0;
  let pendingGraphemes = 0;
  let typingGraphemes = 0;

  for (const c of comparisons) {
    if (c.status === 'correct') {
      correctGraphemes++;
    } else if (c.status === 'incorrect') {
      incorrectGraphemes++;
    } else if (c.status === 'extra') {
      extraGraphemes++;
    } else if (c.status === 'pending') {
      pendingGraphemes++;
    } else if (c.status === 'typing') {
      typingGraphemes++;
    }
  }

  // On an early stop (manual finish in non-time modes) both the in-progress
  // cluster and everything untyped count as missed. When the clock ends a
  // time-mode run, neither does: a cluster mid-composition at the buzzer is
  // no more a mistake than the text the user never reached.
  if (options.finalized && options.countPendingAsMissed) {
    incorrectGraphemes += typingGraphemes + pendingGraphemes;
  }

  const totalGraphemes = correctGraphemes + incorrectGraphemes + extraGraphemes;
  const mistakes = incorrectGraphemes + extraGraphemes;
  const gpm = calculateGPM(correctGraphemes, durationMs);
  const wpm = calculateWPM(gpm);
  // A finalized run with nothing attempted is 0% accurate, not 100%; the
  // 100%-at-zero convention exists only for the live idle display.
  const accuracy =
    options.finalized && totalGraphemes === 0
      ? 0
      : calculateAccuracy(correctGraphemes, totalGraphemes);
  const consistency = calculateConsistency(gpmSamples);

  return {
    gpm,
    wpm,
    accuracy,
    consistency,
    duration: durationMs,
    correctGraphemes,
    incorrectGraphemes,
    extraGraphemes,
    totalGraphemes,
    mistakes,
  };
}
