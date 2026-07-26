import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getEquivalentKhmerUnitStatuses,
  splitKhmerUnits,
  subtractEquivalentKhmerUnits,
} from './khmer-units.ts';

test('Khmer typing units keep each COENG pair intact', () => {
  assert.deepEqual(splitKhmerUnits('ណ្ដាំ'), ['ណ', '្ដ', 'ា', 'ំ']);
});

test('equivalent COENG TA input consumes a COENG DA target unit', () => {
  assert.equal(subtractEquivalentKhmerUnits('ណ្ដាំ', 'ណ្ត'), 'ាំ');
});

test('equivalent COENG units render as completed while later marks remain pending', () => {
  assert.deepEqual(
    getEquivalentKhmerUnitStatuses('ណ្ដាំ', 'ណ្ត'),
    ['correct', 'correct', 'pending', 'pending'],
  );
});

test('base TA and DA units are not equivalent', () => {
  assert.equal(subtractEquivalentKhmerUnits('ដ', 'ត'), 'ដ');
  assert.deepEqual(getEquivalentKhmerUnitStatuses('ដ', 'ត'), ['pending']);
});
