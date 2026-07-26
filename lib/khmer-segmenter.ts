import { khnormal } from 'khmer-normalizer';
import { splitGraphemes } from 'unicode-segmenter/grapheme';
import type { GraphemeComparison } from '@/types/typing';

const COENG = '\u17D2';
const TA = '\u178F';
const COENG_SITE_PATTERN = /\u17D2([\u178F\u178A])/gu;
const COENG_TA_PATTERN = /\u17D2\u178F/gu;

/**
 * Canonicalize Unicode without changing user-authored whitespace.
 *
 * NFC handles general Unicode composition while `khnormal` applies the Khmer
 * encoding-order rules from Unicode L2/22-290. Keeping whitespace untouched is
 * important for typing accuracy: an extra space must remain an extra grapheme.
 */
export function normalizeKhmerText(text: string): string {
  return khnormal(text.normalize('NFC'));
}

/**
 * Normalize target text while retaining its reviewed COENG TA/DA choices.
 *
 * SIL normalization deliberately maps COENG DA to the visually identical
 * COENG TA. Targets need the same encoding-order cleanup without losing the
 * underlying consonant that the NiDA guide should teach. Site choices are
 * restored by occurrence after normalization; malformed input that changes
 * the site count safely falls back to SIL's normalized result.
 */
export function normalizeKhmerTargetText(text: string): string {
  // Restore choices per whitespace-delimited run. Whitespace is a syllable
  // boundary, so normalization never acts across it, and a malformed run (one
  // whose COENG sites don't survive normalization one-to-one) falls back to
  // SIL's output for that run alone instead of stripping every reviewed
  // COENG DA in the document.
  return text
    .split(/(\s+)/)
    .map((run) => (/^\s/.test(run) ? run : restoreCoengChoices(run)))
    .join('');
}

function restoreCoengChoices(run: string): string {
  const nfc = run.normalize('NFC');
  const coengChoices = [...nfc.matchAll(COENG_SITE_PATTERN)]
    .map((match) => match[1]);
  const normalized = normalizeKhmerText(nfc);
  const normalizedSiteCount = normalized.match(COENG_TA_PATTERN)?.length ?? 0;

  if (normalizedSiteCount !== coengChoices.length) return normalized;

  let siteIndex = 0;
  return normalized.replace(
    COENG_TA_PATTERN,
    () => `${COENG}${coengChoices[siteIndex++] ?? TA}`,
  );
}

/**
 * Prepare pasted/generated target text for the app's single-line surface.
 *
 * Joiners (ZWNJ/ZWJ) are removed: they silently corrupt cluster segmentation
 * (khnormal even relocates ZWJ, shifting every later position). Non-ASCII
 * spaces are folded to a regular space so the target never contains a
 * separator that looks like a space but can't be typed as one. ZWSP is kept —
 * it is the NiDA layout's plain-Space output and a legitimate Khmer word
 * separator.
 */
export function prepareTargetText(text: string): string {
  const singleLine = text
    .replace(/\r\n?/g, '\n')
    .replace(/[\u200C\u200D]/g, '')
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
    .replace(/[\t\n\f\v ]+/g, ' ')
    .trim();
  return normalizeKhmerTargetText(singleLine);
}

/**
 * Split text into Unicode 17 extended grapheme clusters (UAX #29).
 * The package is pinned because changing Unicode data changes score semantics.
 */
export function segmentKhmerText(text: string): string[] {
  return [...splitGraphemes(normalizeKhmerText(text))];
}

/** Split normalized target text without erasing its COENG TA/DA choice. */
export function segmentKhmerTargetText(text: string): string[] {
  return [...splitGraphemes(normalizeKhmerTargetText(text))];
}

/**
 * Cluster-level canonicalization cache. compareKhmerInput canonicalizes every
 * target/typed index on every keystroke — ~4,000 khnormal calls per keystroke
 * on a 2,000-grapheme timed target — but the distinct clusters in play number
 * a few hundred, so a small memo removes nearly all of that cost. The cache is
 * a pure function memo; clearing it on overflow only costs recomputation.
 */
const canonicalCache = new Map<string, string>();
const CANONICAL_CACHE_MAX = 4096;

function canonicalCluster(cluster: string): string {
  const cached = canonicalCache.get(cluster);
  if (cached !== undefined) return cached;
  const canonical = normalizeKhmerText(cluster);
  if (canonicalCache.size >= CANONICAL_CACHE_MAX) canonicalCache.clear();
  canonicalCache.set(cluster, canonical);
  return canonical;
}

/**
 * Returns true while the final grapheme is still being composed. Khmer marks
 * can arrive in a keyboard/IME-specific order, so membership is compared as a
 * multiset after canonicalization rather than as a raw string prefix.
 */
function isInProgressCluster(partial: string, full: string): boolean {
  const partialChars = Array.from(canonicalCluster(partial));
  const fullChars = Array.from(canonicalCluster(full));
  if (partialChars.length === 0 || partialChars.length >= fullChars.length) return false;
  if (partialChars[0] !== fullChars[0]) return false;

  const available = new Map<string, number>();
  for (const char of fullChars) {
    available.set(char, (available.get(char) ?? 0) + 1);
  }
  for (const char of partialChars) {
    const count = available.get(char) ?? 0;
    if (count === 0) return false;
    available.set(char, count - 1);
  }
  return true;
}

export function compareKhmerInput(
  target: string[],
  input: string[],
): GraphemeComparison[] {
  const length = Math.max(target.length, input.length);
  const comparisons: GraphemeComparison[] = [];
  const lastInputIndex = input.length - 1;

  for (let index = 0; index < length; index++) {
    if (index >= target.length) {
      comparisons.push({ target: '', typed: input[index], status: 'extra' });
      continue;
    }
    if (index >= input.length) {
      comparisons.push({ target: target[index], typed: null, status: 'pending' });
      continue;
    }

    const typed = input[index];
    const expected = target[index];
    if (canonicalCluster(typed) === canonicalCluster(expected)) {
      comparisons.push({ target: expected, typed, status: 'correct' });
    } else if (index === lastInputIndex && isInProgressCluster(typed, expected)) {
      comparisons.push({ target: expected, typed, status: 'typing' });
    } else {
      comparisons.push({ target: expected, typed, status: 'incorrect' });
    }
  }

  return comparisons;
}
