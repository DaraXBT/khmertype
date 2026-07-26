import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clusterToKeySet,
  decomposeCluster,
  getRemainingKeyPresses,
} from './khmer-keymap.ts';

test('NiDA direct multi-character outputs use one physical chord', () => {
  const cases = [
    ['ាំ', 'a', 'shift'],
    ['េះ', 'v', 'shift'],
    ['ោះ', ';', 'shift'],
    ['ុំ', ',', null],
    ['ុះ', ',', 'shift'],
  ] as const;

  for (const [output, key, modifier] of cases) {
    const plan = decomposeCluster(output);
    assert.equal(plan.length, 1, `${output} should use one chord`);
    assert.equal(plan[0].khmer, output);
    assert.equal(plan[0].key, key);
    assert.equal(plan[0].modifier, modifier);
  }
});

test('NiDA distinguishes zero-width and regular spaces', () => {
  assert.deepEqual(
    decomposeCluster('\u200B').map(({ key, modifier }) => ({ key, modifier })),
    [{ key: 'space', modifier: null }],
  );
  assert.deepEqual(
    decomposeCluster(' ').map(({ key, modifier }) => ({ key, modifier })),
    [{ key: 'space', modifier: 'shift' }],
  );
});

test('NiDA plans composed clusters with the fewest chords', () => {
  const plan = decomposeCluster('កុំ');
  assert.deepEqual(
    plan.map(({ khmer, key, modifier }) => ({ khmer, key, modifier })),
    [
      { khmer: 'ក', key: 'k', modifier: null },
      { khmer: 'ុំ', key: ',', modifier: null },
    ],
  );
});

test('NiDA highlights the shortest plan for only the untyped remainder', () => {
  assert.deepEqual([...clusterToKeySet('កុំ', 'ក')], ['none+,']);
  assert.deepEqual([...clusterToKeySet('កុំ', 'កុ')], ['shift+m']);
  assert.deepEqual([...clusterToKeySet('កុំ', 'កុំ')], []);
});

test('NiDA teaches COENG DA but accepts equivalent COENG TA progress', () => {
  assert.deepEqual(
    getRemainingKeyPresses('ណ្ដ', 'ណ្').map(({ key, modifier }) => ({ key, modifier })),
    [{ key: 'd', modifier: null }],
  );
  assert.deepEqual(getRemainingKeyPresses('ណ្ដាំ', 'ណ្ត'), [
    {
      khmer: 'ាំ',
      key: 'a',
      modifier: 'shift',
      label: 'Shift+A',
    },
  ]);
});
