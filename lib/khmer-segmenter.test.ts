import assert from 'node:assert/strict';
import test from 'node:test';
import {
  segmentKhmerText,
  segmentKhmerTargetText,
  compareKhmerInput,
  normalizeKhmerText,
  normalizeKhmerTargetText,
  prepareTargetText,
} from './khmer-segmenter.ts';

test('segmentKhmerText splits COENG cluster as one grapheme', () => {
  const segments = segmentKhmerText('ខ្ញុំ');
  assert.equal(segments.length, 1);
  assert.equal(segments[0], 'ខ្ញុំ');
});

test('segmentKhmerText treats spaces as separate segments', () => {
  const segments = segmentKhmerText('សួស្តី ពិភពលោក');
  assert.ok(segments.includes(' '));
  assert.ok(segments.length >= 3);
});

test('compareKhmerInput marks correct clusters', () => {
  const target = segmentKhmerText('ខ្ញុំ');
  const input = segmentKhmerText('ខ្ញុំ');
  const result = compareKhmerInput(target, input);
  assert.equal(result[0].status, 'correct');
});

test('compareKhmerInput marks in-progress cluster as typing', () => {
  const target = segmentKhmerText('ខ្ញុំ');
  const input = segmentKhmerText('ខ្ញ');
  const result = compareKhmerInput(target, input);
  assert.equal(result[0].status, 'typing');
});

test('compareKhmerInput marks incorrect cluster', () => {
  const target = segmentKhmerText('ខ្ញុំ');
  const input = segmentKhmerText('ក');
  const result = compareKhmerInput(target, input);
  assert.equal(result[0].status, 'incorrect');
});

test('normalizeKhmerText preserves whitespace exactly as authored', () => {
  assert.equal(normalizeKhmerText('  hello   world  '), '  hello   world  ');
  assert.equal(normalizeKhmerText('hello   world'), 'hello   world');
});

test('segmentKhmerText follows Unicode grapheme boundaries for final consonants', () => {
  assert.deepEqual(segmentKhmerText('ទឹក'), ['ទឹ', 'ក']);
  assert.deepEqual(segmentKhmerText('ក្មេង'), ['ក្មេ', 'ង']);
});

test('segmentKhmerText follows Unicode grapheme boundaries in Khmer words', () => {
  assert.deepEqual(segmentKhmerText('សួស្តី'), ['សួ', 'ស្តី']);
  assert.deepEqual(segmentKhmerText('គ្រួសារ'), ['គ្រួ', 'សា', 'រ']);
  assert.deepEqual(segmentKhmerText('អាកាស'), ['អា', 'កា', 'ស']);
});

test('Khmer-equivalent Unicode orders compare as correct', () => {
  const target = segmentKhmerText('ខ្មែរ ស្ត្រី');
  const input = segmentKhmerText('ខែ្មរ ស្រី្ត');
  const result = compareKhmerInput(target, input);
  assert.ok(result.every((entry) => entry.status === 'correct'));
});

test('target normalization preserves COENG DA while fixing encoding order', () => {
  assert.equal(normalizeKhmerTargetText('ស្រី្ដ'), 'ស្ដ្រី');
  assert.equal(normalizeKhmerTargetText('គ្របដណ្ដប់'), 'គ្របដណ្ដប់');
});

test('target normalization safely handles a standalone malformed COENG site', () => {
  assert.equal(normalizeKhmerTargetText('្ដ'), '្ដ');
});

test('target segmentation retains the reviewed COENG consonant', () => {
  assert.deepEqual(segmentKhmerTargetText('សួស្ដី'), ['សួ', 'ស្ដី']);
});

test('COENG TA and COENG DA remain equivalent for scoring', () => {
  const target = segmentKhmerTargetText('សួស្ដី');
  const input = segmentKhmerText('សួស្តី');
  const result = compareKhmerInput(target, input);
  assert.ok(result.every((entry) => entry.status === 'correct'));
});

test('base TA and DA consonants remain distinct for scoring', () => {
  const target = segmentKhmerTargetText('ដ');
  const input = segmentKhmerText('ត');
  assert.equal(compareKhmerInput(target, input)[0].status, 'incorrect');
});

test('custom target preparation preserves authored COENG DA', () => {
  assert.equal(prepareTargetText('  ស្រី្ដ\nគ្របដណ្ដប់  '), 'ស្ដ្រី គ្របដណ្ដប់');
});

test('repeated whitespace remains visible to scoring', () => {
  const target = segmentKhmerText('ក ខ');
  const input = segmentKhmerText('ក  ខ');
  const result = compareKhmerInput(target, input);
  assert.ok(result.some((entry) => entry.status === 'incorrect' || entry.status === 'extra'));
});

// --- metrics v3: COENG fallback containment and target sanitization ---

test('normalizeKhmerTargetText contains a malformed run to its own fallback', () => {
  // A standalone orphan COENG must not strip the reviewed COENG DA choices
  // from the well-formed words around it.
  const result = normalizeKhmerTargetText('\u1794\u178E\u17D2\u178A\u17B6\u17C6 \u17D2\u178A \u1782\u17D2\u179A\u1794\u178A\u178E\u17D2\u178A\u1794\u17CB');
  assert.ok(result.includes('\u178E\u17D2\u178A\u17B6\u17C6'), `first DA lost in ${result}`);
  assert.ok(result.includes('\u178A\u178E\u17D2\u178A\u1794\u17CB'), `second DA lost in ${result}`);
});

test('prepareTargetText removes joiners that corrupt cluster segmentation', () => {
  assert.equal(prepareTargetText('\u1780\u200C\u1781'), '\u1780\u1781'); // ZWNJ
  assert.equal(prepareTargetText('\u1780\u200D\u1781'), '\u1780\u1781'); // ZWJ
});

test('prepareTargetText folds exotic spaces to a plain space', () => {
  assert.equal(prepareTargetText('\u1780\u00A0\u1781'), '\u1780 \u1781'); // NBSP
  assert.equal(prepareTargetText('\u1780\u3000\u1781'), '\u1780 \u1781'); // ideographic space
  assert.equal(prepareTargetText('\u1780\u2009\u1781'), '\u1780 \u1781'); // thin space
});

test('prepareTargetText keeps ZWSP — the NiDA plain-Space output', () => {
  assert.equal(prepareTargetText('\u1780\u200B\u1781'), '\u1780\u200B\u1781');
});
