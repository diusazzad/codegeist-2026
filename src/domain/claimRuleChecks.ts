import type { DriftFinding } from '../types/audit.js';
import type { GtmClaim, JiraIssueSnapshot, PricingTier } from '../types/claim.js';
import { createDriftFinding } from './diffFormatter.js';

const TIER_RANK: Record<PricingTier, number> = { starter: 1, pro: 2, enterprise: 3 };
const CANCELLED_STATUSES = new Set(['deferred', "won't do", 'cancelled', 'backlog', 'dropped']);
const READY_STATUSES = new Set(['done', 'ready for release', 'released', 'closed']);

export function checkVersionAndStatus(
  claim: GtmClaim,
  issue: JiraIssueSnapshot,
  targetRelease: string,
): DriftFinding | null {
  const claimedRelease = (claim.targetRelease ?? targetRelease).trim();
  const statusLower = issue.status.trim().toLowerCase();
  const isDeferred = Boolean(issue.deferredTo) || CANCELLED_STATUSES.has(statusLower);
  const fixVerNorm = issue.fixVersion?.trim().toLowerCase();
  const versionMismatch = Boolean(fixVerNorm && fixVerNorm !== claimedRelease.toLowerCase());

  if (isDeferred || versionMismatch || !fixVerNorm) {
    return createDriftFinding({
      claim, issue, targetRelease: claimedRelease,
      severity: isDeferred || versionMismatch ? 'blocker' : 'warning',
      reason: isDeferred || versionMismatch ? 'PHANTOM_FEATURE' : 'UNVERIFIED_CLAIM',
      summary: isDeferred || versionMismatch
        ? `${issue.key} (${issue.summary}) is not shipping in ${claimedRelease}`
        : `${issue.key} has no fixVersion set in Jira to verify ${claimedRelease}`,
      expectedValue: `Ships in ${claimedRelease} (Done)`,
      actualValue: `${issue.status} (${issue.deferredTo ?? issue.fixVersion ?? 'unscheduled'})`,
    });
  }
  if (!READY_STATUSES.has(statusLower)) {
    return createDriftFinding({
      claim, issue, targetRelease: claimedRelease, severity: 'warning', reason: 'IN_PROGRESS_FEATURE',
      summary: `${issue.key} is still "${issue.status}" — not yet Ready/Done for ${claimedRelease}`,
      expectedValue: `Done / Ready for ${claimedRelease}`, actualValue: issue.status,
    });
  }
  return null;
}

function checkSlaPromise(claim: GtmClaim, issue: JiraIssueSnapshot, targetRelease: string): DriftFinding | null {
  if (claim.claimedSlaPct === undefined) return null;
  if (issue.slaPct === undefined) {
    return createDriftFinding({
      claim, issue, targetRelease, severity: 'warning', reason: 'UNVERIFIED_CLAIM',
      summary: `${issue.key} lacks SLA metadata in Jira to verify ${claim.claimedSlaPct}% claim`,
      expectedValue: 'Documented SLA % in Jira', actualValue: 'Missing slaPct',
    });
  }
  if (claim.claimedSlaPct <= issue.slaPct) return null;
  return createDriftFinding({
    claim, issue, targetRelease, severity: 'blocker', reason: 'SLA_OVERPROMISE',
    summary: `${issue.key} SLA over-promised (${claim.claimedSlaPct}% vs ${issue.slaPct}%)`,
    expectedValue: `${issue.slaPct}% SLA`, actualValue: `${claim.claimedSlaPct}% in GTM copy`,
  });
}

function checkLatencyPromise(claim: GtmClaim, issue: JiraIssueSnapshot, targetRelease: string): DriftFinding | null {
  if (claim.claimedLatencyMs === undefined) return null;
  if (issue.latencyMs === undefined) {
    return createDriftFinding({
      claim, issue, targetRelease, severity: 'warning', reason: 'UNVERIFIED_CLAIM',
      summary: `${issue.key} lacks latency metadata in Jira to verify ${claim.claimedLatencyMs}ms claim`,
      expectedValue: 'Documented latency ms in Jira', actualValue: 'Missing latencyMs',
    });
  }
  if (claim.claimedLatencyMs >= issue.latencyMs) return null;
  return createDriftFinding({
    claim, issue, targetRelease, severity: 'warning', reason: 'LATENCY_OVERPROMISE',
    summary: `${issue.key} latency promise (${claim.claimedLatencyMs}ms) beats built target (${issue.latencyMs}ms)`,
    expectedValue: `${issue.latencyMs}ms p95`, actualValue: `${claim.claimedLatencyMs}ms in GTM copy`,
  });
}

export function checkNumericPromises(
  claim: GtmClaim,
  issue: JiraIssueSnapshot,
  targetRelease: string,
): DriftFinding[] {
  return [
    checkSlaPromise(claim, issue, targetRelease),
    checkLatencyPromise(claim, issue, targetRelease),
  ].filter((finding): finding is DriftFinding => finding !== null);
}

export function checkTierAndPrState(
  claim: GtmClaim,
  issue: JiraIssueSnapshot,
  targetRelease: string,
): DriftFinding[] {
  const findings: DriftFinding[] = [];
  if (claim.claimedTier) {
    if (!issue.allowedTier) {
      findings.push(createDriftFinding({
        claim, issue, targetRelease, severity: 'warning', reason: 'UNVERIFIED_CLAIM',
        summary: `${issue.key} lacks allowedTier metadata in Jira to verify "${claim.claimedTier}" tier`,
        expectedValue: 'Documented tier in Jira', actualValue: 'Missing allowedTier',
      }));
    } else if (TIER_RANK[claim.claimedTier] < TIER_RANK[issue.allowedTier]) {
      findings.push(createDriftFinding({
        claim, issue, targetRelease, severity: 'blocker', reason: 'TIER_LEAK',
        summary: `${issue.key} promised in "${claim.claimedTier}" plan, restricted in Jira to "${issue.allowedTier}"`,
        expectedValue: `${issue.allowedTier} tier only`, actualValue: `${claim.claimedTier} tier promised`,
      }));
    }
  }
  if (issue.devArtifacts.openPrCount > 0 && READY_STATUSES.has(issue.status.trim().toLowerCase())) {
    findings.push(createDriftFinding({
      claim, issue, targetRelease, severity: 'blocker', reason: 'UNMERGED_PR',
      summary: `${issue.key} marked "${issue.status}" with ${issue.devArtifacts.openPrCount} unmerged PR(s)`,
      expectedValue: '0 open PRs before GA', actualValue: `${issue.devArtifacts.openPrCount} open PR(s)`,
    }));
  }
  return findings;
}
