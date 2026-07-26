import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyCoengAuditExceptions,
  type CoengAuditException,
  type CoengAuditFinding,
} from './coeng-audit.ts';

const findings: CoengAuditFinding[] = [
  {
    entryId: 'sentence-one',
    codePointIndex: 2,
    accepted: 'ត',
    predicted: 'ដ',
    probability: 0.97,
  },
  {
    entryId: 'word-two',
    codePointIndex: 4,
    accepted: 'ដ',
    predicted: 'ត',
    probability: 0.03,
  },
];

test('audit exceptions suppress only an exact reviewed finding', () => {
  const exceptions: CoengAuditException[] = [{
    entryId: 'sentence-one',
    codePointIndex: 2,
    accepted: 'ត',
    predicted: 'ដ',
    reason: 'Approved dual spelling.',
  }];

  const result = applyCoengAuditExceptions(findings, exceptions);
  assert.deepEqual(result.unreviewed, [findings[1]]);
  assert.deepEqual(result.stale, []);
});

test('audit policy returns exceptions that no longer match a finding as stale', () => {
  const stale: CoengAuditException = {
    entryId: 'missing-entry',
    codePointIndex: 1,
    accepted: 'ត',
    predicted: 'ដ',
    reason: 'Previously reviewed.',
  };
  const result = applyCoengAuditExceptions([], [stale]);
  assert.deepEqual(result.stale, [stale]);
});

test('audit policy rejects duplicate exception scopes', () => {
  const duplicate: CoengAuditException = {
    entryId: 'sentence-one',
    codePointIndex: 2,
    accepted: 'ត',
    predicted: 'ដ',
    reason: 'Reviewed.',
  };
  assert.throws(
    () => applyCoengAuditExceptions(findings, [duplicate, duplicate]),
    /Duplicate COENG audit exception/,
  );
});

test('audit policy rejects an exception without a rationale', () => {
  const invalid: CoengAuditException = {
    entryId: 'sentence-one',
    codePointIndex: 2,
    accepted: 'ត',
    predicted: 'ដ',
    reason: '   ',
  };
  assert.throws(
    () => applyCoengAuditExceptions(findings, [invalid]),
    /non-empty reason/,
  );
});
