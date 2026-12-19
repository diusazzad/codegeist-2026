import type { DriftFinding, DriftReason, DriftSeverity, SuggestedRedline } from '../types/audit';
import type { GtmClaim, JiraIssueSnapshot } from '../types/claim';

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

/** Build before/after copy diff grounded in Jira reality for one-click replacement. */
export function buildSuggestedRedline(input: RedlineInput): SuggestedRedline {
  const { reason, claim, issue, targetRelease } = input;
  const before = claim.rawText || '(no claim text)';
  const fallback = buildRedlineCopy(input);

  switch (reason) {
    case 'PHANTOM_FEATURE':
      return { before, after: `[REMOVED for ${targetRelease} — deferred to ${issue?.deferredTo ?? issue?.fixVersion ?? 'unscheduled'}]` };
    case 'IN_PROGRESS_FEATURE':
      return { before, after: `${before} (Coming Soon — target ${issue?.fixVersion ?? targetRelease})` };
    case 'SLA_OVERPROMISE':
      return claim.claimedSlaPct !== undefined && issue?.slaPct !== undefined
        ? { before, after: before.replace(`${claim.claimedSlaPct}%`, `${issue.slaPct}%`) }
        : { before, after: fallback };
    case 'LATENCY_OVERPROMISE':
      return claim.claimedLatencyMs !== undefined && issue?.latencyMs !== undefined
        ? { before, after: before.replace(`${claim.claimedLatencyMs}ms`, `${issue.latencyMs}ms`) }
        : { before, after: fallback };
    case 'TIER_LEAK':
      return claim.claimedTier && issue?.allowedTier
        ? { before, after: before.replace(new RegExp(claim.claimedTier, 'i'), issue.allowedTier) }
        : { before, after: fallback };
    case 'UNMERGED_PR':
      return { before, after: `${before} (Pending PR merge: ${issue?.devArtifacts.openPrCount ?? 'open'} open)` };
    default:
      return { before, after: fallback };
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
    suggestedRedline: buildSuggestedRedline(draft),
  };
}
