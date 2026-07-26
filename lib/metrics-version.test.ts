import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CURRENT_METRICS_VERSION,
  LEGACY_METRICS_VERSION,
  METRICS_VERSIONS,
  PREVIOUS_METRICS_VERSION,
  sanitizeMetricsVersion,
} from './metrics-version.ts';

test('sanitizeMetricsVersion round-trips every known version exactly', () => {
  for (const version of METRICS_VERSIONS) {
    assert.equal(sanitizeMetricsVersion(version), version);
  }
  assert.equal(sanitizeMetricsVersion(LEGACY_METRICS_VERSION), 1);
  assert.equal(sanitizeMetricsVersion(PREVIOUS_METRICS_VERSION), 2);
  assert.equal(sanitizeMetricsVersion(CURRENT_METRICS_VERSION), 3);
});

test('sanitizeMetricsVersion demotes unknown and malformed versions to legacy', () => {
  // A future version (rollback scenario) must land in the incomparable
  // bucket, never be mis-claimed as current.
  assert.equal(sanitizeMetricsVersion(4), LEGACY_METRICS_VERSION);
  assert.equal(sanitizeMetricsVersion(0), LEGACY_METRICS_VERSION);
  assert.equal(sanitizeMetricsVersion(-1), LEGACY_METRICS_VERSION);
  assert.equal(sanitizeMetricsVersion(2.5), LEGACY_METRICS_VERSION);
  assert.equal(sanitizeMetricsVersion('3'), LEGACY_METRICS_VERSION);
  assert.equal(sanitizeMetricsVersion(null), LEGACY_METRICS_VERSION);
  assert.equal(sanitizeMetricsVersion(undefined), LEGACY_METRICS_VERSION);
  assert.equal(sanitizeMetricsVersion(Number.NaN), LEGACY_METRICS_VERSION);
});
