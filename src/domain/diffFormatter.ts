import type { DriftFinding, DriftReason, DriftSeverity } from '../types/audit.js';
import type { GtmClaim, JiraIssueSnapshot } from '../types/claim.js';

export interface RedlineInput {
  reason: DriftReason;
  claim: GtmClaim;
  issue?: JiraIssueSnapshot;
  targetRelease: string;
}

export interface FindingDraft extends RedlineInput {
  severity: DriftSeverity;
  summary: string;
  expectedValue: string;
  actualValue: string;
}

/** Build actionable GTM copy replacements grounded strictly in Jira and PR facts. */
export function buildRedlineCopy({ reason, claim, issue, targetRelease }: RedlineInput): string {
  const key = issue?.key ?? claim.issueKey ?? 'UNLINKED';
  switch (reason) {
    case 'PHANTOM_FEATURE': {
      const target = issue?.deferredTo ?? issue?.fixVersion ?? 'unscheduled';
      return `Remove "${key}" from ${targetRelease} launch copy — Jira status is "${issue?.status ?? 'Unknown'}" (target: ${target}).`;
    }
    case 'IN_PROGRESS_FEATURE':
      return `Mark "${key}" as Coming Soon or hold announcement until Jira moves from "${issue?.status ?? 'Unknown'}" to Done.`;
    case 'SLA_OVERPROMISE':
      return `Update SLA in copy from ${claim.claimedSlaPct ?? 'current'}% to ${issue?.slaPct ?? 'documented'}% per Jira ${key}.`;
    case 'LATENCY_OVERPROMISE':
      return `Update latency claim from ${claim.claimedLatencyMs ?? 'current'}ms to ${issue?.latencyMs ?? 'documented'}ms per Jira ${key}.`;
    case 'TIER_LEAK':
      return `Move "${key}" capability from "${claim.claimedTier ?? 'claimed'}" tier to "${issue?.allowedTier ?? 'restricted'}" tier (${issue?.status ?? 'Unknown'}).`;
    case 'UNMERGED_PR': {
      const urls = issue?.devArtifacts.openPrUrls.join(', ') || 'check repo';
      return `Hold GA announcement for ${key}: ${issue?.devArtifacts.openPrCount ?? 'open'} PR(s) still open (${urls}).`;
    }
    case 'UNVERIFIED_CLAIM':
      return `Document fixVersion, SLA, latency, or tier metadata in Jira ${key} before publishing GTM claim.`;
    case 'UNLINKED_ISSUE':
      return `Link a valid Jira issue key to verify claim: "${claim.rawText}".`;
    case 'EMPTY_CLAIMS':
      return 'Add at least one Jira issue reference or verifiable SLA/tier claim before launch review.';
  }
}

export function createDriftFinding(draft: FindingDraft): DriftFinding {
  return {
    claimId: draft.claim.id,
    lineNumber: draft.claim.lineNumber,
    sourcePage: draft.claim.sourcePage,
    issueKey: draft.issue?.key ?? draft.claim.issueKey,
    severity: draft.severity,
    reason: draft.reason,
    summary: draft.summary,
    expectedValue: draft.expectedValue,
    actualValue: draft.actualValue,
    redline: buildRedlineCopy(draft),
  };
}
