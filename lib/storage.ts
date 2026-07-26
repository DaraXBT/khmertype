import type { SavedResult, PersonalBest } from '@/types/results';
import type { UserSettings } from '@/types/settings';
import {
  GPM_SAMPLES_MAX,
  RAW_INPUT_MAX,
  REPLAY_MAX,
  sanitizePersonalBest,
  sanitizeResults,
  sanitizeSettings,
} from '@/lib/validate';

const KEYS = {
  results: 'khmertype_results',
  settings: 'khmertype_settings',
  pb: 'khmertype_pb',
} as const;

const MAX_RESULTS = 100;

function isClient(): boolean {
  return typeof window !== 'undefined';
}

/**
 * Cap heavy payload fields before they hit LocalStorage. The read-side
 * sanitizers truncate to the same limits, so bytes beyond them could be
 * written but never read back — pure quota waste.
 */
function truncateForStorage(result: SavedResult): SavedResult {
  return {
    ...result,
    rawInput: result.rawInput?.slice(0, RAW_INPUT_MAX),
    replay: result.replay?.slice(0, REPLAY_MAX),
    gpmSamples: result.gpmSamples?.slice(0, GPM_SAMPLES_MAX),
  };
}

export const storage = {
  getResults(): SavedResult[] {
    if (!isClient()) return [];
    try {
      const raw = localStorage.getItem(KEYS.results);
      if (!raw) return [];
      return sanitizeResults(JSON.parse(raw));
    } catch {
      return [];
    }
  },

  addResult(result: SavedResult): void {
    if (!isClient()) return;
    try {
      const results = this.getResults();
      const updated = [truncateForStorage(result), ...results].slice(0, MAX_RESULTS);
      localStorage.setItem(KEYS.results, JSON.stringify(updated));
    } catch {
      // Quota exceeded: evict the oldest half of history and retry once, so a
      // full store degrades to shorter history instead of silently dropping
      // every new result forever.
      try {
        const results = this.getResults();
        const reduced = [
          truncateForStorage(result),
          ...results.slice(0, Math.floor(MAX_RESULTS / 2)),
        ];
        localStorage.setItem(KEYS.results, JSON.stringify(reduced));
      } catch {
        // storage genuinely unavailable
      }
    }
  },

  getSettings(): UserSettings | null {
    if (!isClient()) return null;
    try {
      const raw = localStorage.getItem(KEYS.settings);
      if (!raw) return null;
      return sanitizeSettings(JSON.parse(raw));
    } catch {
      return null;
    }
  },

  saveSettings(settings: UserSettings): void {
    if (!isClient()) return;
    try {
      localStorage.setItem(KEYS.settings, JSON.stringify(settings));
    } catch {
      // storage may be unavailable
    }
  },

  getPersonalBest(): PersonalBest {
    if (!isClient()) return {};
    try {
      const raw = localStorage.getItem(KEYS.pb);
      if (!raw) return {};
      return sanitizePersonalBest(JSON.parse(raw));
    } catch {
      return {};
    }
  },

  updatePersonalBest(result: SavedResult): void {
    if (!isClient()) return;
    try {
      const pb = this.getPersonalBest();
      const byMode = pb[result.metricsVersion] ?? {};
      const current = byMode[result.mode];
      if (!current || result.stats.gpm > current.stats.gpm) {
        pb[result.metricsVersion] = { ...byMode, [result.mode]: result };
        localStorage.setItem(KEYS.pb, JSON.stringify(pb));
      }
    } catch {
      // storage may be unavailable
    }
  },

  clearResults(): void {
    if (!isClient()) return;
    try {
      localStorage.removeItem(KEYS.results);
      localStorage.removeItem(KEYS.pb);
    } catch {
      // storage may be unavailable
    }
  },

  clearAll(): void {
    if (!isClient()) return;
    try {
      localStorage.removeItem(KEYS.results);
      localStorage.removeItem(KEYS.settings);
      localStorage.removeItem(KEYS.pb);
    } catch {
      // storage may be unavailable
    }
  },
};
