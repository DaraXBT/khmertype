/**
 * Scoring-semantics version stamped on every saved result and used to bucket
 * personal bests, because results scored under different rules must never be
 * compared directly.
 *
 * - v1 — legacy pre-grapheme scoring.
 * - v2 — grapheme-cluster scoring (positional comparison, COENG TA/DA
 *   equivalence).
 * - v3 — completion waits for the final cluster to be fully committed, GPM
 *   sampling averages over throttled-tab gaps and never goes negative, and
 *   finalized empty runs score 0% accuracy.
 */
export const LEGACY_METRICS_VERSION = 1 as const;
export const PREVIOUS_METRICS_VERSION = 2 as const;
export const CURRENT_METRICS_VERSION = 3 as const;

export type MetricsVersion =
  | typeof LEGACY_METRICS_VERSION
  | typeof PREVIOUS_METRICS_VERSION
  | typeof CURRENT_METRICS_VERSION;

/** Every version this build can interpret, oldest first. */
export const METRICS_VERSIONS: readonly MetricsVersion[] = [
  LEGACY_METRICS_VERSION,
  PREVIOUS_METRICS_VERSION,
  CURRENT_METRICS_VERSION,
];

const KNOWN_METRICS_VERSIONS: ReadonlySet<number> = new Set(METRICS_VERSIONS);

/**
 * Known versions round-trip exactly; anything else (corrupt data, or rows
 * written by a newer build after a rollback) is demoted to the legacy bucket
 * rather than mis-claimed as comparable to current scores.
 */
export function sanitizeMetricsVersion(value: unknown): MetricsVersion {
  return typeof value === 'number' && KNOWN_METRICS_VERSIONS.has(value)
    ? (value as MetricsVersion)
    : LEGACY_METRICS_VERSION;
}
