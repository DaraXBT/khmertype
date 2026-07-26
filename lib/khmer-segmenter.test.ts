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

test('normalizeKhmerText collapses whitespace without trimming edges', () => {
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
