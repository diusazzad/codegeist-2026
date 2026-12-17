import type { DriftFinding, DriftSeverity, LaunchVerdict } from '../types/audit.js';

const SEVERITY_PENALTY: Record<DriftSeverity, number> = {
  blocker: 22,
  warning: 10,
  info: 4,
};

/** Compute deterministic 0-100 Launch Truth Score; fail-closed on empty claims. */
export function calculateTruthScore(totalClaims: number, findings: DriftFinding[]): number {
  if (totalClaims <= 0) return 0;

  const penaltySum = findings.reduce(
    (sum, finding) => sum + SEVERITY_PENALTY[finding.severity],
    0,
  );

  return Math.max(0, Math.min(100, 100 - penaltySum));
}

/** Assign GO, HOLD, or BLOCKED gate deterministically from score and blocker flags. */
export function determineLaunchVerdict(
  score: number,
  findings: DriftFinding[],
  totalClaims: number,
): LaunchVerdict {
  if (totalClaims <= 0) return 'HOLD';

  const hasBlocker = findings.some((f) => f.severity === 'blocker');
  if (hasBlocker || score < 60) return 'BLOCKED';

  const hasWarning = findings.some((f) => f.severity === 'warning');
  if (hasWarning || score < 85) return 'HOLD';

  return 'GO';
}
