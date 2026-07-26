import { TypingStats, TestMode, GraphemeComparison } from './typing';
import type { MetricsVersion } from '@/lib/metrics-version';

export interface GraphemeReplayEntry {
  target: string;
  typed: string | null;
  status: GraphemeComparison['status'];
}

export interface SavedResult {
  id: string;
  timestamp: number;
  metricsVersion: MetricsVersion;
  stats: TypingStats;
  mode: TestMode;
  textSnippet: string;
  rawInput?: string;
  replay?: GraphemeReplayEntry[];
  gpmSamples?: number[];
}

export type PersonalBestByMode = Partial<Record<TestMode, SavedResult>>;
export type PersonalBest = Partial<Record<MetricsVersion, PersonalBestByMode>>;

export interface TestCompletionData {
  metricsVersion: MetricsVersion;
  stats: TypingStats;
  mode: TestMode;
  text: string;
  rawInput: string;
  replay: GraphemeReplayEntry[];
  gpmSamples: number[];
}
