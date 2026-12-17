import type { DriftFinding } from '../types/audit.js';
import type { GtmClaim, JiraIssueSnapshot } from '../types/claim.js';
import {
  checkNumericPromises,
  checkTierAndPrState,
  checkVersionAndStatus,
} from './claimRuleChecks.js';
import { createDriftFinding } from './diffFormatter.js';

function evaluateSingleClaim(
  claim: GtmClaim,
  issueMap: ReadonlyMap<string, JiraIssueSnapshot>,
  targetRelease: string,
): DriftFinding[] {
  if (!claim.issueKey) {
    return [createDriftFinding({
      claim, targetRelease, severity: 'warning', reason: 'UNLINKED_ISSUE',
      summary: 'Verifiable metric or tier promise has no Jira issue key',
      expectedValue: 'Linked Jira key (e.g. VAULT-102)', actualValue: 'No Jira key found',
    })];
  }

  const issue = issueMap.get(claim.issueKey);
  if (!issue) {
    return [createDriftFinding({
      claim, targetRelease, severity: 'blocker', reason: 'UNLINKED_ISSUE',
      summary: `Referenced issue ${claim.issueKey} was not found in release context`,
      expectedValue: `${claim.issueKey} in Jira`, actualValue: 'Missing / inaccessible issue',
    })];
  }

  const shipFinding = checkVersionAndStatus(claim, issue, targetRelease);
  return [
    ...(shipFinding ? [shipFinding] : []),
    ...checkNumericPromises(claim, issue, targetRelease),
    ...checkTierAndPrState(claim, issue, targetRelease),
  ];
}

/** Compare parsed GTM promises against live Jira and Teamwork Graph facts. */
export function compareClaimsToReality(
  claims: GtmClaim[],
  issueMap: ReadonlyMap<string, JiraIssueSnapshot>,
  targetRelease: string,
): DriftFinding[] {
  return claims.flatMap((claim) => evaluateSingleClaim(claim, issueMap, targetRelease));
}
