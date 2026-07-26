export type AuditSeverity = 'info' | 'low' | 'moderate' | 'high' | 'critical';

export interface NpmAuditAdvisory {
  source: number;
  name: string;
  severity: AuditSeverity;
  title: string;
  url: string;
}

export interface NpmAuditVulnerability {
  name: string;
  severity: AuditSeverity;
  via: Array<string | NpmAuditAdvisory>;
}

export interface NpmAuditReport {
  auditReportVersion: number;
  vulnerabilities: Record<string, NpmAuditVulnerability>;
}

export interface AuditException {
  id: string;
  packages: string[];
  viaPackages: string[];
  severity: AuditSeverity;
  reason: string;
  action: string;
}

export interface AuditExceptionPolicy {
  schemaVersion: 1;
  reviewedAt: string;
  expiresAt: string;
  exceptions: AuditException[];
}

export interface AuditEvaluation {
  blocking: string[];
  warnings: string[];
  accepted: string[];
}

function advisoryIds(vulnerability: NpmAuditVulnerability): string[] {
  return vulnerability.via
    .filter((item): item is NpmAuditAdvisory => typeof item !== 'string')
    .map((item) => item.url.match(/GHSA-[a-z0-9-]+/i)?.[0])
    .filter((id): id is string => Boolean(id));
}

function viaPackages(vulnerability: NpmAuditVulnerability): string[] {
  return vulnerability.via.filter((item): item is string => typeof item === 'string');
}

function matchesException(
  vulnerability: NpmAuditVulnerability,
  exception: AuditException,
): boolean {
  if (!exception.packages.includes(vulnerability.name)) return false;
  if (exception.severity !== vulnerability.severity) return false;

  const ids = advisoryIds(vulnerability);
  if (ids.length > 0) return ids.includes(exception.id);

  const dependencies = viaPackages(vulnerability);
  return dependencies.length > 0 && dependencies.every((name) => exception.viaPackages.includes(name));
}

function exceptionExpired(policy: AuditExceptionPolicy, now: Date): boolean {
  const expiresAt = Date.parse(`${policy.expiresAt}T23:59:59.999Z`);
  return Number.isNaN(expiresAt) || now.getTime() > expiresAt;
}

export function evaluateAuditReport(
  report: NpmAuditReport,
  policy: AuditExceptionPolicy,
  now = new Date(),
): AuditEvaluation {
  const result: AuditEvaluation = { blocking: [], warnings: [], accepted: [] };
  const expired = exceptionExpired(policy, now);

  for (const vulnerability of Object.values(report.vulnerabilities)) {
    const label = `${vulnerability.name} (${vulnerability.severity})`;

    if (vulnerability.severity === 'high' || vulnerability.severity === 'critical') {
      result.blocking.push(`Blocking vulnerability: ${label}.`);
      continue;
    }
    if (vulnerability.severity !== 'moderate') continue;

    const exception = policy.exceptions.find((candidate) => matchesException(vulnerability, candidate));
    if (!exception) {
      result.warnings.push(`Unreviewed moderate vulnerability: ${label}.`);
      continue;
    }
    if (expired) {
      result.blocking.push(`Audit exception ${exception.id} expired while ${label} remains installed.`);
      continue;
    }
    result.accepted.push(`Accepted ${exception.id} for ${label}: ${exception.reason}`);
  }

  return result;
}
