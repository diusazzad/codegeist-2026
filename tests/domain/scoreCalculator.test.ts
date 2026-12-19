import { describe, expect, it } from 'vitest';
import { buildRedlineCopy } from '../../src/domain/diffFormatter.js';
import { calculateTruthScore, determineLaunchVerdict } from '../../src/domain/scoreCalculator.js';
import type { DriftFinding } from '../../src/types/audit.js';

function mockFinding(severity: DriftFinding['severity'], reason: DriftFinding['reason']): DriftFinding {
  return {
    claimId: 'c1',
    lineNumber: 1,
    sourcePage: 'Blog',
    severity,
    reason,
    summary: 'test',
    expectedValue: 'a',
    actualValue: 'b',
    redline: 'fix',
    suggestedRedline: { before: 'a', after: 'b' },
  };
}

describe('scoreCalculator and diffFormatter', () => {
  it('computes bounded score and verdict thresholds cleanly', () => {
    expect(calculateTruthScore(0, [])).toBe(0);
    expect(determineLaunchVerdict(0, [], 0)).toBe('HOLD');

    const warnings = [mockFinding('warning', 'UNVERIFIED_CLAIM')];
    expect(calculateTruthScore(1, warnings)).toBe(90);
    expect(determineLaunchVerdict(90, warnings, 1)).toBe('HOLD');

    expect(determineLaunchVerdict(84, [mockFinding('info', 'EMPTY_CLAIMS')], 1)).toBe('HOLD');
    expect(determineLaunchVerdict(59, [], 1)).toBe('BLOCKED');
    expect(determineLaunchVerdict(100, [], 2)).toBe('GO');
  });

  it('formats PHANTOM_FEATURE copy neutrally without fake status assumptions', () => {
    const redline = buildRedlineCopy({
      reason: 'PHANTOM_FEATURE',
      targetRelease: 'v3.0',
      claim: { id: 'c1', sourcePage: 'Blog', lineNumber: 1, rawText: 'VAULT-9', issueKey: 'VAULT-9' },
      issue: {
        key: 'VAULT-9',
        summary: 'Test',
        status: "Won't Do",
        fixVersion: 'v3.2',
        devArtifacts: { openPrCount: 0, mergedPrCount: 0, openPrUrls: [] },
      },
    });
    expect(redline).toContain("Won't Do");
    expect(redline).toContain('v3.2');
  });
});
