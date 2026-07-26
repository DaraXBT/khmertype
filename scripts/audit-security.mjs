import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { evaluateAuditReport } from '../lib/security-audit.ts';

function readPolicy() {
  const path = resolve(process.cwd(), 'config/audit-exceptions.json');
  const value = JSON.parse(readFileSync(path, 'utf8'));
  if (
    value?.schemaVersion !== 1 ||
    typeof value.reviewedAt !== 'string' ||
    typeof value.expiresAt !== 'string' ||
    !Array.isArray(value.exceptions)
  ) {
    throw new Error('config/audit-exceptions.json does not match schema version 1.');
  }
  for (const exception of value.exceptions) {
    if (
      typeof exception?.id !== 'string' ||
      !Array.isArray(exception.packages) ||
      !Array.isArray(exception.viaPackages) ||
      typeof exception.severity !== 'string' ||
      typeof exception.reason !== 'string' ||
      typeof exception.action !== 'string'
    ) {
      throw new Error(`Audit exception ${exception?.id ?? '<unknown>'} is malformed.`);
    }
  }
  return value;
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const audit = spawnSync(npm, ['audit', '--json'], {
  cwd: process.cwd(),
  encoding: 'utf8',
  maxBuffer: 10 * 1024 * 1024,
});

if (audit.error) throw audit.error;
if (!audit.stdout.trim()) {
  throw new Error(`npm audit returned no JSON output (exit ${audit.status ?? 'unknown'}).`);
}

const report = JSON.parse(audit.stdout);
const policy = readPolicy();
const result = evaluateAuditReport(report, policy);

for (const message of result.accepted) console.log(`ACCEPTED: ${message}`);
for (const message of result.warnings) console.warn(`WARNING: ${message}`);
for (const message of result.blocking) console.error(`BLOCKING: ${message}`);

const counts = report.metadata?.vulnerabilities;
if (counts) {
  console.log(
    `Audit totals: ${counts.total ?? 0} total, ${counts.moderate ?? 0} moderate, ` +
    `${counts.high ?? 0} high, ${counts.critical ?? 0} critical.`,
  );
}

if (result.blocking.length > 0) {
  process.exitCode = 1;
} else {
  console.log(`Security gate passed; exception review expires ${policy.expiresAt}.`);
}
