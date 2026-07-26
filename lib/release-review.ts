import { createHash } from 'node:crypto';
import type { CorpusEntry, CorpusManifest } from './corpus-metadata.ts';
import { CURRENT_METRICS_VERSION } from './metrics-version.ts';

export const REQUIRED_NIDA_SCENARIOS = [
  'time-60',
  'time-120',
  'graphemes-50',
  'practice-all',
  'practice-category',
  'custom-ime',
  'direct-shortcut',
  'regular-space',
  'zero-width-space',
  'mobile-layout',
] as const;

export type NidaScenarioId = (typeof REQUIRED_NIDA_SCENARIOS)[number];
export type ReviewEntryDecision = 'approved' | 'change-requested' | 'rejected';
export type ReviewFindingSeverity = 'low' | 'moderate' | 'high' | 'blocking';

export interface ReviewableCorpusEntry extends CorpusEntry {
  kind: 'sentence' | 'vocabulary';
}

export interface CorpusEntryReview {
  id: string;
  textSha256: string;
  decision: ReviewEntryDecision;
  suggestedText?: string;
  notes?: string;
}

export interface CorpusLanguageReviewEvidence {
  schemaVersion: 1;
  corpusVersion: string;
  reviewerId: string;
  role: 'khmer-language';
  reviewedAt: string;
  decision: 'approved' | 'changes-requested';
  entries: CorpusEntryReview[];
}

export interface NidaScenarioReview {
  id: NidaScenarioId;
  status: 'passed' | 'failed';
  notes?: string;
}

export interface NidaReviewFinding {
  severity: ReviewFindingSeverity;
  summary: string;
}

export interface NidaUsabilityEvidence {
  schemaVersion: 1;
  appVersion: string;
  metricsVersion: typeof CURRENT_METRICS_VERSION;
  reviewerId: string;
  role: 'nida-usability';
  reviewedAt: string;
  decision: 'approved' | 'changes-requested';
  scenarios: NidaScenarioReview[];
  findings: NidaReviewFinding[];
}

export interface ReleaseReadinessInput {
  manifest: CorpusManifest;
  entries: ReviewableCorpusEntry[];
  languageEvidence: CorpusLanguageReviewEvidence | null;
  usabilityEvidence: NidaUsabilityEvidence | null;
}

export interface ReleaseReadinessResult {
  ready: boolean;
  blockers: string[];
}

export function hashCorpusText(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function escapeTsv(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\t/g, '\\t')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

export function createCorpusReviewTsv(entries: ReviewableCorpusEntry[]): string {
  const header = [
    'id',
    'kind',
    'category',
    'text',
    'text_sha256',
    'decision',
    'suggested_text',
    'notes',
  ].join('\t');
  const rows = [...entries]
    .sort((a, b) => a.id.localeCompare(b.id, 'en'))
    .map((entry) => [
      entry.id,
      entry.kind,
      entry.category,
      entry.text,
      hashCorpusText(entry.text),
      '',
      '',
      '',
    ].map(escapeTsv).join('\t'));
  return `${[header, ...rows].join('\n')}\n`;
}

function unescapeTsv(value: string): string {
  return value.replace(/\\(\\|t|r|n)/g, (_match, token: string) => {
    if (token === 't') return '\t';
    if (token === 'r') return '\r';
    if (token === 'n') return '\n';
    return '\\';
  });
}

export function parseCorpusReviewTsv(tsv: string): CorpusEntryReview[] {
  const lines = tsv.replace(/\r\n?/g, '\n').split('\n').filter((line) => line.length > 0);
  const expectedHeader = [
    'id',
    'kind',
    'category',
    'text',
    'text_sha256',
    'decision',
    'suggested_text',
    'notes',
  ].join('\t');
  if (lines[0] !== expectedHeader) {
    throw new Error('Corpus review TSV header does not match the supported schema.');
  }

  const reviews: CorpusEntryReview[] = [];
  const seen = new Set<string>();
  for (const [offset, line] of lines.slice(1).entries()) {
    const fields = line.split('\t').map(unescapeTsv);
    if (fields.length !== 8) {
      throw new Error(`Corpus review TSV row ${offset + 2} must contain 8 fields.`);
    }
    const [id, , , , textSha256, decision, suggestedText, notes] = fields;
    if (seen.has(id)) throw new Error(`Corpus review TSV repeats ID ${id}.`);
    seen.add(id);
    if (!/^[a-f0-9]{64}$/.test(textSha256)) {
      throw new Error(`Corpus review TSV row ${offset + 2} has an invalid text hash.`);
    }
    if (!['approved', 'change-requested', 'rejected'].includes(decision)) {
      throw new Error(`Corpus review TSV row ${offset + 2} has an invalid review decision.`);
    }
    reviews.push({
      id,
      textSha256,
      decision: decision as ReviewEntryDecision,
      ...(suggestedText ? { suggestedText } : {}),
      ...(notes ? { notes } : {}),
    });
  }
  return reviews;
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function validateManifest(input: ReleaseReadinessInput, blockers: string[]): void {
  const { manifest } = input;
  if (manifest.reviewStatus !== 'approved') {
    blockers.push(`Corpus manifest review status is ${manifest.reviewStatus}; approval is pending.`);
  }

  const requiredRoles = ['khmer-language', 'nida-usability'] as const;
  for (const role of requiredRoles) {
    const matches = manifest.reviews.filter((review) => review.role === role);
    if (matches.length !== 1) {
      blockers.push(`Manifest must contain exactly one ${role} review record.`);
      continue;
    }
    const review = matches[0];
    if (review.decision !== 'approved' || review.reviewedAt === null) {
      blockers.push(`Manifest ${role} review is not approved.`);
    } else if (!isIsoDate(review.reviewedAt)) {
      blockers.push(`Manifest ${role} review date is invalid.`);
    }
  }

  const reviewerIds = manifest.reviews.map((review) => review.reviewerId);
  if (reviewerIds.length !== new Set(reviewerIds).size) {
    blockers.push('Manifest reviewer identities must be distinct.');
  }
}

function validateLanguageReview(input: ReleaseReadinessInput, blockers: string[]): void {
  const evidence = input.languageEvidence;
  if (!evidence) {
    blockers.push('Khmer language evidence is missing.');
    return;
  }
  if (evidence.schemaVersion !== 1 || evidence.role !== 'khmer-language') {
    blockers.push('Khmer language evidence schema or role is invalid.');
  }
  if (evidence.corpusVersion !== input.manifest.version) {
    blockers.push('Khmer language evidence targets a different corpus version.');
  }
  if (!isIsoDate(evidence.reviewedAt)) {
    blockers.push('Khmer language evidence review date is invalid.');
  }
  if (evidence.decision !== 'approved') {
    blockers.push(`Khmer language evidence decision is ${evidence.decision}.`);
  }

  const manifestReview = input.manifest.reviews.find((review) => review.role === 'khmer-language');
  if (manifestReview && manifestReview.reviewerId !== evidence.reviewerId) {
    blockers.push('Khmer language evidence reviewer does not match the manifest.');
  }
  if (manifestReview && manifestReview.reviewedAt !== evidence.reviewedAt) {
    blockers.push('Manifest Khmer language evidence date does not match the signed evidence.');
  }

  const reviewsById = new Map<string, CorpusEntryReview>();
  for (const review of evidence.entries) {
    if (reviewsById.has(review.id)) {
      blockers.push(`Khmer language evidence repeats corpus ID ${review.id}.`);
    }
    reviewsById.set(review.id, review);
  }

  const corpusIds = new Set(input.entries.map((entry) => entry.id));
  for (const review of evidence.entries) {
    if (!corpusIds.has(review.id)) {
      blockers.push(`Khmer language evidence contains unknown corpus ID ${review.id}.`);
    }
  }

  for (const entry of input.entries) {
    const review = reviewsById.get(entry.id);
    if (!review) {
      blockers.push(`Khmer language evidence is missing corpus ID ${entry.id}.`);
      continue;
    }
    if (review.textSha256 !== hashCorpusText(entry.text)) {
      blockers.push(`Khmer language evidence hash does not match corpus ID ${entry.id}.`);
    }
    if (review.decision !== 'approved') {
      blockers.push(`Corpus ID ${entry.id} remains ${review.decision}.`);
    }
  }
}

function validateUsabilityReview(input: ReleaseReadinessInput, blockers: string[]): void {
  const evidence = input.usabilityEvidence;
  if (!evidence) {
    blockers.push('NiDA usability evidence is missing.');
    return;
  }
  if (evidence.schemaVersion !== 1 || evidence.role !== 'nida-usability') {
    blockers.push('NiDA usability evidence schema or role is invalid.');
  }
  if (evidence.metricsVersion !== CURRENT_METRICS_VERSION) {
    blockers.push(
      `NiDA usability evidence must cover metrics version ${CURRENT_METRICS_VERSION}.`,
    );
  }
  if (!isIsoDate(evidence.reviewedAt)) {
    blockers.push('NiDA usability evidence review date is invalid.');
  }
  if (evidence.decision !== 'approved') {
    blockers.push(`NiDA usability evidence decision is ${evidence.decision}.`);
  }

  const manifestReview = input.manifest.reviews.find((review) => review.role === 'nida-usability');
  if (manifestReview && manifestReview.reviewerId !== evidence.reviewerId) {
    blockers.push('NiDA usability evidence reviewer does not match the manifest.');
  }
  if (manifestReview && manifestReview.reviewedAt !== evidence.reviewedAt) {
    blockers.push('Manifest NiDA usability evidence date does not match the signed evidence.');
  }
  if (input.languageEvidence?.reviewerId === evidence.reviewerId) {
    blockers.push('Language and NiDA usability reviewers must be distinct people.');
  }

  const scenarioIds = new Set<NidaScenarioId>();
  for (const scenario of evidence.scenarios) {
    if (scenarioIds.has(scenario.id)) {
      blockers.push(`NiDA usability scenario ${scenario.id} is duplicated.`);
    }
    scenarioIds.add(scenario.id);
  }
  for (const required of REQUIRED_NIDA_SCENARIOS) {
    const scenario = evidence.scenarios.find((candidate) => candidate.id === required);
    if (!scenario || scenario.status !== 'passed') {
      blockers.push(`Required NiDA usability scenario ${required} has not passed.`);
    }
  }

  for (const finding of evidence.findings) {
    if (finding.severity === 'blocking' || finding.severity === 'high') {
      blockers.push(`Unresolved ${finding.severity} NiDA finding: ${finding.summary}`);
    }
  }
}

export function evaluateReleaseReadiness(input: ReleaseReadinessInput): ReleaseReadinessResult {
  const blockers: string[] = [];
  validateManifest(input, blockers);
  validateLanguageReview(input, blockers);
  validateUsabilityReview(input, blockers);
  return { ready: blockers.length === 0, blockers };
}
