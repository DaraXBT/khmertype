import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizePersonalBest, sanitizeResults, sanitizeSettings } from './validate.ts';
import { CURRENT_METRICS_VERSION } from './metrics-version.ts';
import { storage } from './storage.ts';
import type { SavedResult } from '../types/results.ts';

test('sanitizeResults drops corrupt entries', () => {
  const results = sanitizeResults([
    {
      id: 'ok',
      timestamp: 1,
      mode: 'time',
      textSnippet: 'ខ្ញុំ',
      stats: {
        gpm: 40,
        wpm: 8,
        accuracy: 98,
        consistency: 90,
        duration: 60000,
        correctGraphemes: 40,
        incorrectGraphemes: 1,
        extraGraphemes: 0,
        totalGraphemes: 41,
        mistakes: 1,
      },
    },
    { bad: true },
    null,
  ]);

  assert.equal(results.length, 1);
  assert.equal(results[0].id, 'ok');
  assert.equal(results[0].metricsVersion, 1);
});

test('sanitizeResults preserves current metrics and raw input', () => {
  const [result] = sanitizeResults([
    {
      id: 'v2',
      timestamp: 2,
      metricsVersion: CURRENT_METRICS_VERSION,
      mode: 'time',
      textSnippet: 'ខ្មែរ',
      rawInput: 'ខែ្មរ',
      stats: {
        gpm: 50,
        wpm: 10,
        accuracy: 100,
        consistency: 100,
        duration: 60000,
        correctGraphemes: 50,
        incorrectGraphemes: 0,
        extraGraphemes: 0,
        totalGraphemes: 50,
        mistakes: 0,
      },
    },
  ]);

  assert.equal(result.metricsVersion, CURRENT_METRICS_VERSION);
  assert.equal(result.rawInput, 'ខែ្មរ');
});

test('sanitizePersonalBest wraps the legacy flat shape under v1', () => {
  const legacy = sanitizePersonalBest({
    time: {
      id: 'legacy',
      timestamp: 1,
      mode: 'time',
      textSnippet: 'ខ្ញុំ',
      stats: {
        gpm: 40,
        wpm: 8,
        accuracy: 98,
        consistency: 90,
        duration: 60000,
        correctGraphemes: 40,
        incorrectGraphemes: 1,
        extraGraphemes: 0,
        totalGraphemes: 41,
        mistakes: 1,
      },
    },
  });

  assert.equal(legacy[1]?.time?.id, 'legacy');
  assert.equal(legacy[1]?.time?.metricsVersion, 1);
  assert.equal(legacy[2], undefined);
});

test('sanitizePersonalBest keeps v1 and v2 scores isolated', () => {
  const base = {
    timestamp: 1,
    mode: 'time',
    textSnippet: 'ខ្មែរ',
    stats: {
      gpm: 40,
      wpm: 8,
      accuracy: 98,
      consistency: 90,
      duration: 60000,
      correctGraphemes: 40,
      incorrectGraphemes: 1,
      extraGraphemes: 0,
      totalGraphemes: 41,
      mistakes: 1,
    },
  };
  const personalBests = sanitizePersonalBest({
    1: { time: { ...base, id: 'v1', metricsVersion: 1 } },
    2: { time: { ...base, id: 'v2', metricsVersion: 2 } },
  });

  assert.equal(personalBests[1]?.time?.id, 'v1');
  assert.equal(personalBests[2]?.time?.id, 'v2');
});

test('sanitizePersonalBest round-trips all three version buckets', () => {
  const base = {
    timestamp: 1,
    mode: 'time',
    textSnippet: 'ខ្មែរ',
    stats: {
      gpm: 40,
      wpm: 8,
      accuracy: 98,
      consistency: 90,
      duration: 60000,
      correctGraphemes: 40,
      incorrectGraphemes: 1,
      extraGraphemes: 0,
      totalGraphemes: 41,
      mistakes: 1,
    },
  };
  const personalBests = sanitizePersonalBest({
    1: { time: { ...base, id: 'v1', metricsVersion: 1 } },
    2: { time: { ...base, id: 'v2', metricsVersion: 2 } },
    3: { time: { ...base, id: 'v3', metricsVersion: 3 } },
  });

  assert.equal(personalBests[1]?.time?.id, 'v1');
  assert.equal(personalBests[2]?.time?.id, 'v2');
  assert.equal(personalBests[3]?.time?.id, 'v3');
  assert.equal(personalBests[3]?.time?.metricsVersion, 3);
});

test('storage updates personal bests within their own metrics version', () => {
  const values = new Map<string, string>();
  const localStorageMock = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear(),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
  } satisfies Storage;

  Object.defineProperty(globalThis, 'window', { value: {}, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
    configurable: true,
  });

  const makeResult = (id: string, metricsVersion: 1 | 2, gpm: number): SavedResult => ({
    id,
    metricsVersion,
    timestamp: 1,
    mode: 'time',
    textSnippet: 'ខ្មែរ',
    stats: {
      gpm,
      wpm: Math.round(gpm / 5),
      accuracy: 100,
      consistency: 100,
      duration: 60000,
      correctGraphemes: gpm,
      incorrectGraphemes: 0,
      extraGraphemes: 0,
      totalGraphemes: gpm,
      mistakes: 0,
    },
  });

  try {
    storage.updatePersonalBest(makeResult('legacy', 1, 80));
    storage.updatePersonalBest(makeResult('current', 2, 50));
    storage.updatePersonalBest(makeResult('slower-current', 2, 40));

    const personalBests = storage.getPersonalBest();
    assert.equal(personalBests[1]?.time?.id, 'legacy');
    assert.equal(personalBests[2]?.time?.id, 'current');
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('sanitizeSettings applies practice defaults for legacy storage', () => {
  const result = sanitizeSettings({
    theme: 'khmer-night',
    testMode: 'practice',
    timeOption: 60,
    lengthOption: 50,
    caretStyle: 'line',
    fontSize: 'md',
    showLiveStats: true,
    soundEnabled: false,
    smoothCaret: true,
    strictMode: false,
    showKeyGuide: false,
    showKeyboard: false,
  });

  assert.equal(result?.practiceWordCount, 25);
  assert.equal(result?.practiceCategory, 'all');
});

test('addResult truncates heavy payloads and survives quota exhaustion', () => {
  const values = new Map<string, string>();
  let failNextWrites = 0;
  const localStorageMock = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (failNextWrites > 0) {
        failNextWrites--;
        throw new DOMException('quota', 'QuotaExceededError');
      }
      values.set(key, value);
    },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear(),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
  } satisfies Storage;

  Object.defineProperty(globalThis, 'window', { value: {}, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
    configurable: true,
  });

  const bigResult = (id: string): SavedResult => ({
    id,
    metricsVersion: CURRENT_METRICS_VERSION,
    timestamp: 1,
    mode: 'practice',
    textSnippet: 'ខ្មែរ',
    rawInput: 'ក'.repeat(30000),
    replay: Array.from({ length: 600 }, () => ({
      target: 'ក',
      typed: 'ក',
      status: 'correct' as const,
    })),
    gpmSamples: Array.from({ length: 40 }, () => 60),
    stats: {
      gpm: 60,
      wpm: 12,
      accuracy: 100,
      consistency: 100,
      duration: 60000,
      correctGraphemes: 60,
      incorrectGraphemes: 0,
      extraGraphemes: 0,
      totalGraphemes: 60,
      mistakes: 0,
    },
  });

  try {
    // Write-side truncation: what lands in storage is capped at what the
    // read-side sanitizers would keep anyway.
    storage.addResult(bigResult('first'));
    const stored = JSON.parse(values.get('khmertype_results') ?? '[]');
    assert.equal(stored[0].rawInput.length, 20000);
    assert.equal(stored[0].replay.length, 500);
    assert.equal(stored[0].gpmSamples.length, 24);

    // Quota exhaustion: the first write throws, the eviction retry succeeds,
    // and the new result is at the head of the reduced list.
    failNextWrites = 1;
    storage.addResult(bigResult('second'));
    const afterQuota = JSON.parse(values.get('khmertype_results') ?? '[]');
    assert.equal(afterQuota[0].id, 'second');

    // Total unavailability: both writes throw and addResult must not.
    failNextWrites = 2;
    storage.addResult(bigResult('third'));
    const unchanged = JSON.parse(values.get('khmertype_results') ?? '[]');
    assert.equal(unchanged[0].id, 'second');
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
