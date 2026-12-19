export type DriftSeverity = 'blocker' | 'warning' | 'info';

export type DriftReason =
  | 'PHANTOM_FEATURE'
  | 'IN_PROGRESS_FEATURE'
  | 'SLA_OVERPROMISE'
  | 'LATENCY_OVERPROMISE'
  | 'TIER_LEAK'
  | 'UNMERGED_PR'
  | 'UNVERIFIED_CLAIM'
  | 'UNLINKED_ISSUE'
  | 'EMPTY_CLAIMS';

export type LaunchVerdict = 'GO' | 'HOLD' | 'BLOCKED';

export interface SuggestedRedline {
  before: string;
  after: string;
}

export interface DriftFinding {
  claimId: string;
  lineNumber: number;
  sourcePage: string;
  issueKey?: string;
  severity: DriftSeverity;
  reason: DriftReason;
  summary: string;
  expectedValue: string;
  actualValue: string;
  redline: string;
  suggestedRedline: SuggestedRedline;
}

export interface LaunchAuditReport {
  pageTitle: string;
  targetRelease: string;
  truthScore: number;
  verdict: LaunchVerdict;
  totalClaims: number;
  cleanClaimCount: number;
  findings: DriftFinding[];
  auditedAt: string;
}
