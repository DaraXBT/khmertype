import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateAuditReport,
  type AuditExceptionPolicy,
  type NpmAuditReport,
} from './security-audit.ts';

const knownPolicy: AuditExceptionPolicy = {
  schemaVersion: 1,
  reviewedAt: '2026-07-17',
  expiresAt: '2026-08-17',
  exceptions: [
    {
      id: 'GHSA-qx2v-qp2m-jg93',
      packages: ['next', 'postcss'],
      viaPackages: ['postcss'],
      severity: 'moderate',
      reason: 'Next pins PostCSS; application content is never stringified as CSS.',
      action: 'Monitor Next.js for a supported PostCSS update.',
    },
  ],
};

function report(): NpmAuditReport {
  return {
    auditReportVersion: 2,
    vulnerabilities: {
      next: {
        name: 'next',
        severity: 'moderate',
        via: ['postcss'],
      },
      postcss: {
        name: 'postcss',
        severity: 'moderate',
        via: [
          {
            source: 1117015,
            name: 'postcss',
            severity: 'moderate',
            title: 'PostCSS has XSS via unescaped style output',
            url: 'https://github.com/advisories/GHSA-qx2v-qp2m-jg93',
          },
        ],
      },
    },
  };
}

test('active exception accepts only the known Next/PostCSS moderate advisory', () => {
  const result = evaluateAuditReport(report(), knownPolicy, new Date('2026-07-17T00:00:00Z'));

  assert.deepEqual(result.blocking, []);
  assert.equal(result.accepted.length, 2);
  assert.deepEqual(result.warnings, []);
});

test('high and critical vulnerabilities always block CI', () => {
  const audit = report();
  audit.vulnerabilities.evil = {
    name: 'evil',
    severity: 'high',
    via: [],
  };

  const result = evaluateAuditReport(audit, knownPolicy, new Date('2026-07-17T00:00:00Z'));
  assert.ok(result.blocking.some((message) => message.includes('evil')));
});

test('unknown moderate vulnerabilities warn without blocking', () => {
  const audit = report();
  audit.vulnerabilities.other = {
    name: 'other',
    severity: 'moderate',
    via: [],
  };

  const result = evaluateAuditReport(audit, knownPolicy, new Date('2026-07-17T00:00:00Z'));
  assert.deepEqual(result.blocking, []);
  assert.ok(result.warnings.some((message) => message.includes('other')));
});

test('expired exceptions block while the vulnerability remains installed', () => {
  const result = evaluateAuditReport(report(), knownPolicy, new Date('2026-08-18T00:00:00Z'));

  assert.ok(result.blocking.some((message) => message.includes('expired')));
  assert.equal(result.accepted.length, 0);
});

test('an exception cannot mask a different advisory on the same package', () => {
  const audit = report();
  audit.vulnerabilities.postcss.via = [
    {
      source: 999,
      name: 'postcss',
      severity: 'moderate',
      title: 'Different issue',
      url: 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc',
    },
  ];

  const result = evaluateAuditReport(audit, knownPolicy, new Date('2026-07-17T00:00:00Z'));
  assert.ok(result.warnings.some((message) => message.includes('postcss')));
  assert.equal(result.accepted.some((message) => message.includes('postcss')), false);
});
