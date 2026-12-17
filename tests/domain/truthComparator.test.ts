import { describe, expect, it } from 'vitest';
import { compareClaimsToReality } from '../../src/domain/truthComparator.js';
import type { GtmClaim, JiraIssueSnapshot } from '../../src/types/claim.js';

const baseIssue: JiraIssueSnapshot = {
  key: 'VAULT-200',
  summary: 'Audit Stream',
  status: 'Done',
  fixVersion: 'v3.0',
  allowedTier: 'enterprise',
  slaPct: 99.9,
  latencyMs: 300,
  devArtifacts: { openPrCount: 0, mergedPrCount: 1, openPrUrls: [] },
};

describe('compareClaimsToReality', () => {
  it('flags missing or unlinked Jira issue keys safely', () => {
    const claims: GtmClaim[] = [
      { id: 'c1', sourcePage: 'Blog', lineNumber: 1, rawText: '99.99% SLA', claimedSlaPct: 99.99 },
      { id: 'c2', sourcePage: 'Blog', lineNumber: 2, rawText: 'VAULT-999 ships', issueKey: 'VAULT-999' },
    ];
    const findings = compareClaimsToReality(claims, new Map([['VAULT-200', baseIssue]]), 'v3.0');
    expect(findings.map((f) => f.reason)).toEqual(['UNLINKED_ISSUE', 'UNLINKED_ISSUE']);
    expect(findings[0]?.severity).toBe('warning');
    expect(findings[1]?.severity).toBe('blocker');
  });

  it('detects deferred features, SLA/latency overpromises, tier leaks, and open PRs', () => {
    const riskyIssue: JiraIssueSnapshot = {
      ...baseIssue,
      key: 'VAULT-201',
      status: 'Ready for Release',
      deferredTo: 'v3.1',
      devArtifacts: { openPrCount: 2, mergedPrCount: 0, openPrUrls: ['https://bitbucket.org/pr/9'] },
    };
    const claim: GtmClaim = {
      id: 'c3',
      sourcePage: 'Pricing',
      lineNumber: 4,
      rawText: 'Starter plan gets 99.99% SLA at 100ms in v3.0 (VAULT-201)',
      issueKey: 'VAULT-201',
      targetRelease: 'v3.0',
      claimedTier: 'starter',
      claimedSlaPct: 99.99,
      claimedLatencyMs: 100,
    };
    const reasons = compareClaimsToReality([claim], new Map([['VAULT-201', riskyIssue]]), 'v3.0').map((f) => f.reason);
    expect(reasons).toEqual([
      'PHANTOM_FEATURE',
      'SLA_OVERPROMISE',
      'LATENCY_OVERPROMISE',
      'TIER_LEAK',
      'UNMERGED_PR',
    ]);
  });

  it('fails closed with UNVERIFIED_CLAIM when Jira omits SLA, latency, tier, or fixVersion', () => {
    const sparseIssue: JiraIssueSnapshot = {
      key: 'VAULT-202',
      summary: 'Minimal ticket',
      status: 'Done',
      devArtifacts: { openPrCount: 0, mergedPrCount: 1, openPrUrls: [] },
    };
    const claim: GtmClaim = {
      id: 'c4',
      sourcePage: 'Blog',
      lineNumber: 1,
      rawText: 'Pro plan gets 99.9% SLA at 200ms (VAULT-202)',
      issueKey: 'VAULT-202',
      claimedTier: 'pro',
      claimedSlaPct: 99.9,
      claimedLatencyMs: 200,
    };
    const findings = compareClaimsToReality([claim], new Map([['VAULT-202', sparseIssue]]), 'v3.0');
    expect(findings).toHaveLength(4);
    expect(findings.every((f) => f.reason === 'UNVERIFIED_CLAIM' && f.severity === 'warning')).toBe(true);
  });
});
