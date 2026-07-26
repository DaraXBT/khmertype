export type CoengConsonant = 'ត' | 'ដ';

export interface CoengAuditFinding {
  entryId: string;
  codePointIndex: number;
  accepted: CoengConsonant;
  predicted: CoengConsonant;
  probability: number;
}

export interface CoengAuditException {
  entryId: string;
  codePointIndex: number;
  accepted: CoengConsonant;
  predicted: CoengConsonant;
  reason: string;
}

export interface CoengAuditResolution {
  unreviewed: CoengAuditFinding[];
  stale: CoengAuditException[];
}

function scopeKey(entryId: string, codePointIndex: number): string {
  return `${entryId}:${codePointIndex}`;
}

export function applyCoengAuditExceptions(
  findings: readonly CoengAuditFinding[],
  exceptions: readonly CoengAuditException[],
): CoengAuditResolution {
  const exceptionsByScope = new Map<string, CoengAuditException>();
  for (const exception of exceptions) {
    if (exception.reason.trim().length === 0) {
      throw new Error('Every COENG audit exception requires a non-empty reason.');
    }
    const key = scopeKey(exception.entryId, exception.codePointIndex);
    if (exceptionsByScope.has(key)) {
      throw new Error(`Duplicate COENG audit exception for ${key}.`);
    }
    exceptionsByScope.set(key, exception);
  }

  const usedScopes = new Set<string>();
  const unreviewed = findings.filter((finding) => {
    const key = scopeKey(finding.entryId, finding.codePointIndex);
    const exception = exceptionsByScope.get(key);
    if (
      exception &&
      exception.accepted === finding.accepted &&
      exception.predicted === finding.predicted
    ) {
      usedScopes.add(key);
      return false;
    }
    return true;
  });

  const stale = exceptions.filter((exception) => (
    !usedScopes.has(scopeKey(exception.entryId, exception.codePointIndex))
  ));

  return { unreviewed, stale };
}
