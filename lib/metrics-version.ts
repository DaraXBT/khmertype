export const LEGACY_METRICS_VERSION = 1 as const;
export const CURRENT_METRICS_VERSION = 2 as const;

export type MetricsVersion =
  | typeof LEGACY_METRICS_VERSION
  | typeof CURRENT_METRICS_VERSION;

export function sanitizeMetricsVersion(value: unknown): MetricsVersion {
  return value === CURRENT_METRICS_VERSION
    ? CURRENT_METRICS_VERSION
    : LEGACY_METRICS_VERSION;
}
