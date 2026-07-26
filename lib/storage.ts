import type { SavedResult, PersonalBest } from '@/types/results';
import type { UserSettings } from '@/types/settings';
import { sanitizePersonalBest, sanitizeResults, sanitizeSettings } from '@/lib/validate';

const KEYS = {
  results: 'khmertype_results',
  settings: 'khmertype_settings',
  pb: 'khmertype_pb',
} as const;

const MAX_RESULTS = 100;

function isClient(): boolean {
  return typeof window !== 'undefined';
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
      const updated = [result, ...results].slice(0, MAX_RESULTS);
      localStorage.setItem(KEYS.results, JSON.stringify(updated));
    } catch {
      // storage may be full or unavailable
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
