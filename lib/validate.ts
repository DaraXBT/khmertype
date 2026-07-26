import type { SavedResult, PersonalBest } from '@/types/results';
import type {
  UserSettings,
  ThemeName,
  CaretStyle,
  FontSize,
  PracticeWordCount,
  PracticeCategory,
  StopOnError,
  IndicateTypos,
} from '@/types/settings';
import type { GraphemeReplayEntry } from '@/types/results';
import type { GraphemeStatus } from '@/types/typing';
import type { TestMode, TimeOption, LengthOption } from '@/types/typing';
import { DEFAULT_SETTINGS, themes } from '@/lib/themes';
import {
  LEGACY_METRICS_VERSION,
  METRICS_VERSIONS,
  sanitizeMetricsVersion,
  type MetricsVersion,
} from '@/lib/metrics-version';

const THEME_NAMES = new Set<string>(Object.keys(themes));
const TEST_MODES = new Set<TestMode>(['time', 'length', 'practice', 'custom']);
const TIME_OPTIONS = new Set<number>([15, 30, 60, 120]);
const LENGTH_OPTIONS = new Set<number>([25, 50, 100, 200]);
const CARET_STYLES = new Set<CaretStyle>(['line', 'block', 'underline']);
const FONT_SIZES = new Set<FontSize>(['sm', 'md', 'lg', 'xl']);
const PRACTICE_WORD_COUNTS = new Set<number>([10, 25, 50]);
const PRACTICE_CATEGORIES = new Set<PracticeCategory>([
  'all', 'weak', 'body', 'nature', 'food', 'animals', 'everyday', 'school',
]);
const STOP_ON_ERROR = new Set<StopOnError>(['off', 'letter']);
const INDICATE_TYPOS = new Set<IndicateTypos>(['off', 'underline']);
const GRAPHEME_STATUSES = new Set<GraphemeStatus>([
  'pending', 'correct', 'incorrect', 'extra', 'typing',
]);
export const REPLAY_MAX = 500;
export const RAW_INPUT_MAX = 20000;
// Must be >= MAX_GPM_SAMPLES (typing-metrics) or persisted runs lose samples.
export const GPM_SAMPLES_MAX = 24;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

export function sanitizeTheme(value: unknown): ThemeName {
  if (typeof value === 'string' && THEME_NAMES.has(value)) {
    return value as ThemeName;
  }
  return DEFAULT_SETTINGS.theme;
}

export function sanitizeSettings(raw: unknown): UserSettings | null {
  if (!isRecord(raw)) return null;

  const testMode = TEST_MODES.has(raw.testMode as TestMode)
    ? (raw.testMode as TestMode)
    : DEFAULT_SETTINGS.testMode;
  const timeOption = TIME_OPTIONS.has(raw.timeOption as number)
    ? (raw.timeOption as TimeOption)
    : DEFAULT_SETTINGS.timeOption;
  const lengthOption = LENGTH_OPTIONS.has(raw.lengthOption as number)
    ? (raw.lengthOption as LengthOption)
    : DEFAULT_SETTINGS.lengthOption;

  return {
    theme: sanitizeTheme(raw.theme),
    caretStyle: CARET_STYLES.has(raw.caretStyle as CaretStyle)
      ? (raw.caretStyle as CaretStyle)
      : DEFAULT_SETTINGS.caretStyle,
    fontSize: FONT_SIZES.has(raw.fontSize as FontSize)
      ? (raw.fontSize as FontSize)
      : DEFAULT_SETTINGS.fontSize,
    showLiveStats: asBoolean(raw.showLiveStats, DEFAULT_SETTINGS.showLiveStats),
    soundEnabled: asBoolean(raw.soundEnabled, DEFAULT_SETTINGS.soundEnabled),
    smoothCaret: asBoolean(raw.smoothCaret, DEFAULT_SETTINGS.smoothCaret),
    strictMode: asBoolean(raw.strictMode, DEFAULT_SETTINGS.strictMode),
    testMode,
    timeOption,
    lengthOption,
    showKeyGuide: asBoolean(raw.showKeyGuide, DEFAULT_SETTINGS.showKeyGuide),
    showKeyboard: asBoolean(raw.showKeyboard, DEFAULT_SETTINGS.showKeyboard),
    practiceWordCount: PRACTICE_WORD_COUNTS.has(raw.practiceWordCount as number)
      ? (raw.practiceWordCount as PracticeWordCount)
      : DEFAULT_SETTINGS.practiceWordCount,
    practiceCategory: PRACTICE_CATEGORIES.has(raw.practiceCategory as PracticeCategory)
      ? (raw.practiceCategory as PracticeCategory)
      : DEFAULT_SETTINGS.practiceCategory,
    showTimerBar: asBoolean(raw.showTimerBar, DEFAULT_SETTINGS.showTimerBar),
    blindMode: asBoolean(raw.blindMode, DEFAULT_SETTINGS.blindMode),
    stopOnError: STOP_ON_ERROR.has(raw.stopOnError as StopOnError)
      ? (raw.stopOnError as StopOnError)
      : DEFAULT_SETTINGS.stopOnError,
    paceCaret: asBoolean(raw.paceCaret, DEFAULT_SETTINGS.paceCaret),
    indicateTypos: INDICATE_TYPOS.has(raw.indicateTypos as IndicateTypos)
      ? (raw.indicateTypos as IndicateTypos)
      : DEFAULT_SETTINGS.indicateTypos,
  };
}

function sanitizeReplayEntry(raw: unknown): GraphemeReplayEntry | null {
  if (!isRecord(raw)) return null;
  if (!GRAPHEME_STATUSES.has(raw.status as GraphemeStatus)) return null;
  return {
    target: asString(raw.target, ''),
    typed: raw.typed === null || typeof raw.typed === 'string' ? raw.typed : null,
    status: raw.status as GraphemeStatus,
  };
}

function sanitizeReplay(raw: unknown): GraphemeReplayEntry[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const entries = raw
    .slice(0, REPLAY_MAX)
    .map(sanitizeReplayEntry)
    .filter((e): e is GraphemeReplayEntry => e !== null);
  return entries.length > 0 ? entries : undefined;
}

function sanitizeGpmSamples(raw: unknown): number[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const samples = raw
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    .slice(0, GPM_SAMPLES_MAX);
  return samples.length > 0 ? samples : undefined;
}

function sanitizeStats(raw: unknown): SavedResult['stats'] | null {
  if (!isRecord(raw)) return null;
  return {
    gpm: asNumber(raw.gpm, 0),
    wpm: asNumber(raw.wpm, 0),
    accuracy: asNumber(raw.accuracy, 0),
    consistency: asNumber(raw.consistency, 0),
    duration: asNumber(raw.duration, 0),
    correctGraphemes: asNumber(raw.correctGraphemes, 0),
    incorrectGraphemes: asNumber(raw.incorrectGraphemes, 0),
    extraGraphemes: asNumber(raw.extraGraphemes, 0),
    totalGraphemes: asNumber(raw.totalGraphemes, 0),
    mistakes: asNumber(raw.mistakes, 0),
  };
}

function sanitizeResult(raw: unknown): SavedResult | null {
  if (!isRecord(raw)) return null;
  const stats = sanitizeStats(raw.stats);
  if (!stats) return null;
  if (!TEST_MODES.has(raw.mode as TestMode)) return null;

  return {
    id: asString(raw.id, ''),
    timestamp: asNumber(raw.timestamp, 0),
    metricsVersion: sanitizeMetricsVersion(raw.metricsVersion),
    stats,
    mode: raw.mode as TestMode,
    textSnippet: asString(raw.textSnippet, ''),
    rawInput: typeof raw.rawInput === 'string'
      ? raw.rawInput.slice(0, RAW_INPUT_MAX)
      : undefined,
    replay: sanitizeReplay(raw.replay),
    gpmSamples: sanitizeGpmSamples(raw.gpmSamples),
  };
}

export function sanitizeResults(raw: unknown): SavedResult[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(sanitizeResult).filter((r): r is SavedResult => r !== null && r.id.length > 0);
}

export function sanitizePersonalBest(raw: unknown): PersonalBest {
  if (!isRecord(raw)) return {};
  const pb: PersonalBest = {};

  const readVersion = (
    version: MetricsVersion,
    value: unknown,
  ): PersonalBest[MetricsVersion] | undefined => {
    if (!isRecord(value)) return undefined;
    const byMode: NonNullable<PersonalBest[MetricsVersion]> = {};
    for (const mode of TEST_MODES) {
      const entry = sanitizeResult(value[mode]);
      if (entry) byMode[mode] = { ...entry, metricsVersion: version };
    }
    return Object.keys(byMode).length > 0 ? byMode : undefined;
  };

  let hasNested = false;
  for (const version of METRICS_VERSIONS) {
    const nested = readVersion(version, raw[version]);
    if (nested) {
      pb[version] = nested;
      hasNested = true;
    }
  }

  // Pre-v2 storage was a flat mode -> result object. Preserve it as v1.
  if (!hasNested) {
    const legacy = readVersion(LEGACY_METRICS_VERSION, raw);
    if (legacy) pb[LEGACY_METRICS_VERSION] = legacy;
  }
  return pb;
}
