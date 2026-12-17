import { describe, expect, it } from 'vitest';
import {
  CLOUDVAULT_JIRA_ISSUES,
  CLOUDVAULT_LAUNCH_PAGE,
  CLOUDVAULT_RELEASE,
} from '../../src/domain/demoCaseStudy.js';
import { runLaunchAudit } from '../../src/services/auditRunner.js';

describe('runLaunchAudit', () => {
  it('catches all four CloudVault v3.0 case study traps and returns BLOCKED verdict', () => {
    const report = runLaunchAudit({
      pageTitle: CLOUDVAULT_LAUNCH_PAGE.title,
      content: CLOUDVAULT_LAUNCH_PAGE.content,
      targetRelease: CLOUDVAULT_RELEASE,
      issues: CLOUDVAULT_JIRA_ISSUES,
      auditedAt: '2026-12-16T00:00:00.000Z',
    });

    expect(report.totalClaims).toBe(5);
    expect(report.cleanClaimCount).toBe(1);
    expect(report.verdict).toBe('BLOCKED');
    expect(report.truthScore).toBe(0);

    const reasons = report.findings.map((f) => f.reason);
    expect(reasons).toContain('PHANTOM_FEATURE');
    expect(reasons).toContain('IN_PROGRESS_FEATURE');
    expect(reasons).toContain('SLA_OVERPROMISE');
    expect(reasons).toContain('LATENCY_OVERPROMISE');
    expect(reasons).toContain('TIER_LEAK');
    expect(reasons).toContain('UNMERGED_PR');
  });

  it('returns GO with score 100 when GTM claims match shipped Jira reality', () => {
    const report = runLaunchAudit({
      pageTitle: 'Verified Launch Slice',
      content: '- Multi-Region Key Rotation ships in v3.0 for Pro plan (VAULT-101).',
      targetRelease: 'v3.0',
      issues: CLOUDVAULT_JIRA_ISSUES,
    });

    expect(report.verdict).toBe('GO');
    expect(report.truthScore).toBe(100);
    expect(report.findings).toEqual([]);
  });

  it('fails safe with HOLD verdict and score 0 when page has no verifiable claims', () => {
    const report = runLaunchAudit({
      pageTitle: 'Blank Marketing Draft',
      content: 'Exciting updates coming soon!',
      targetRelease: 'v3.0',
      issues: CLOUDVAULT_JIRA_ISSUES,
    });

    expect(report.verdict).toBe('HOLD');
    expect(report.truthScore).toBe(0);
    expect(report.findings[0]?.reason).toBe('EMPTY_CLAIMS');
  });
});
