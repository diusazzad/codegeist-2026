import { parseGtmClaims } from '../domain/claimParser.js';
import { createDriftFinding } from '../domain/diffFormatter.js';
import { calculateTruthScore, determineLaunchVerdict } from '../domain/scoreCalculator.js';
import { compareClaimsToReality } from '../domain/truthComparator.js';
import type { DriftFinding, LaunchAuditReport } from '../types/audit.js';
import type { LaunchAuditInput } from '../types/claim.js';

function createEmptyPageFinding(pageTitle: string, targetRelease: string): DriftFinding {
  return createDriftFinding({
    claim: { id: 'empty-page', sourcePage: pageTitle, lineNumber: 1, rawText: '' },
    targetRelease,
    severity: 'info',
    reason: 'EMPTY_CLAIMS',
    summary: 'No Jira keys or quantitative GTM claims detected on this page.',
    expectedValue: 'At least 1 verifiable claim',
    actualValue: '0 claims parsed',
  });
}

/** Execute end-to-end deterministic LaunchTruth audit on a GTM Confluence document. */
export function runLaunchAudit(input: LaunchAuditInput): LaunchAuditReport {
  const auditedAt = input.auditedAt ?? new Date().toISOString();
  const claims = parseGtmClaims(input.pageTitle, input.content, input.targetRelease);
  const issueMap = new Map(input.issues.map((i) => [i.key.trim().toUpperCase(), i]));
  const findings = compareClaimsToReality(claims, issueMap, input.targetRelease);

  if (claims.length === 0) {
    findings.push(createEmptyPageFinding(input.pageTitle, input.targetRelease));
  }

  const flaggedIds = new Set(findings.map((finding) => finding.claimId));
  const cleanClaimCount = claims.filter((claim) => !flaggedIds.has(claim.id)).length;
  const truthScore = calculateTruthScore(claims.length, findings);

  return {
    pageTitle: input.pageTitle,
    targetRelease: input.targetRelease,
    truthScore,
    verdict: determineLaunchVerdict(truthScore, findings, claims.length),
    totalClaims: claims.length,
    cleanClaimCount,
    findings,
    auditedAt,
  };
}
