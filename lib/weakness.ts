import type { SavedResult } from '@/types/results';
import { CURRENT_METRICS_VERSION } from '@/lib/metrics-version';
import { segmentKhmerTargetText } from '@/lib/khmer-segmenter';
import { KHMER_VOCAB } from '@/lib/khmer-vocabulary';

export interface ClusterWeakness {
  cluster: string;
  attempts: number;
  misses: number;
  /** misses / attempts, in [0, 1]. */
  missRate: number;
}

/** A cluster must have been faced this often before it can be called weak. */
export const WEAKNESS_MIN_ATTEMPTS = 4;
/** Below this miss rate a cluster is considered fine. */
export const WEAKNESS_MIN_MISS_RATE = 0.15;
/** Only the most recent results count — old habits fade. */
export const WEAKNESS_RESULT_WINDOW = 30;
/** How many weak clusters to surface/target at once. */
export const WEAKNESS_MAX_CLUSTERS = 8;

/** Practice text mixes in some easy words so a drill is not pure frustration. */
const POOL_MIN_WORDS = 3;
const POOL_MAX_WORDS = 14;

const SKIP_TARGETS = new Set([' ', '​']);

interface WeaknessOptions {
  minAttempts?: number;
  minMissRate?: number;
  resultWindow?: number;
  limit?: number;
}

/**
 * Rank the clusters this user misses most, from the replay data of their
 * recent v3 results (newest first, as storage.getResults returns them).
 * Only committed outcomes count: 'correct' and 'incorrect'. Pending clusters
 * were never reached, 'typing' was never finished, and 'extra' has no target.
 */
export function aggregateWeakClusters(
  results: readonly SavedResult[],
  options: WeaknessOptions = {},
): ClusterWeakness[] {
  const {
    minAttempts = WEAKNESS_MIN_ATTEMPTS,
    minMissRate = WEAKNESS_MIN_MISS_RATE,
    resultWindow = WEAKNESS_RESULT_WINDOW,
    limit = WEAKNESS_MAX_CLUSTERS,
  } = options;

  const counts = new Map<string, { attempts: number; misses: number }>();
  let considered = 0;

  for (const result of results) {
    if (considered >= resultWindow) break;
    if (result.metricsVersion !== CURRENT_METRICS_VERSION) continue;
    if (!result.replay || result.replay.length === 0) continue;
    considered += 1;

    for (const entry of result.replay) {
      if (!entry.target || SKIP_TARGETS.has(entry.target)) continue;
      if (entry.status !== 'correct' && entry.status !== 'incorrect') continue;
      const record = counts.get(entry.target) ?? { attempts: 0, misses: 0 };
      record.attempts += 1;
      if (entry.status === 'incorrect') record.misses += 1;
      counts.set(entry.target, record);
    }
  }

  const weak: ClusterWeakness[] = [];
  for (const [cluster, { attempts, misses }] of counts) {
    if (attempts < minAttempts) continue;
    const missRate = misses / attempts;
    if (missRate < minMissRate) continue;
    weak.push({ cluster, attempts, misses, missRate });
  }

  weak.sort(
    (a, b) =>
      b.missRate - a.missRate ||
      b.attempts - a.attempts ||
      a.cluster.localeCompare(b.cluster),
  );
  return weak.slice(0, limit);
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

/**
 * Build a practice word pool weighted toward the user's weak clusters: every
 * vocabulary word is scored by the summed miss rate of the weak clusters it
 * contains, and the highest scorers form the drill pool. Returns null when
 * there is not enough signal (no weak clusters, or too few matching words) —
 * the caller should fall back to regular practice.
 */
export function buildWeakPracticeWords(
  count: number,
  results: readonly SavedResult[],
  random: () => number = Math.random,
): string[] | null {
  const weak = aggregateWeakClusters(results);
  if (weak.length === 0) return null;

  const rateByCluster = new Map(weak.map((w) => [w.cluster, w.missRate]));
  const allWords: string[] = Object.values(KHMER_VOCAB).flat();

  const scored = allWords
    .map((word) => {
      let score = 0;
      for (const cluster of segmentKhmerTargetText(word)) {
        score += rateByCluster.get(cluster) ?? 0;
      }
      return { word, score };
    })
    .filter((entry) => entry.score > 0);

  if (scored.length < POOL_MIN_WORDS) return null;

  scored.sort((a, b) => b.score - a.score || a.word.localeCompare(b.word));
  const pool = scored.slice(0, POOL_MAX_WORDS).map((entry) => entry.word);

  const selected: string[] = [];
  while (selected.length < count) {
    const batch = shuffle(pool, random);
    if (
      selected.length > 0 &&
      batch.length > 1 &&
      selected[selected.length - 1] === batch[0]
    ) {
      [batch[0], batch[1]] = [batch[1], batch[0]];
    }
    selected.push(...batch);
  }
  return selected.slice(0, count);
}

export function buildWeakPracticeText(
  count: number,
  results: readonly SavedResult[],
  random: () => number = Math.random,
): string | null {
  const words = buildWeakPracticeWords(count, results, random);
  return words ? words.join(' ') : null;
}
