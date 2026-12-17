export type PricingTier = 'starter' | 'pro' | 'enterprise';

export interface GtmClaim {
  id: string;
  sourcePage: string;
  lineNumber: number;
  rawText: string;
  issueKey?: string;
  targetRelease?: string;
  claimedTier?: PricingTier;
  claimedSlaPct?: number;
  claimedLatencyMs?: number;
}

export interface DevArtifactStatus {
  openPrCount: number;
  mergedPrCount: number;
  openPrUrls: string[];
}

export interface JiraIssueSnapshot {
  key: string;
  summary: string;
  status: string;
  fixVersion?: string;
  deferredTo?: string;
  allowedTier?: PricingTier;
  slaPct?: number;
  latencyMs?: number;
  devArtifacts: DevArtifactStatus;
}

export interface LaunchAuditInput {
  pageTitle: string;
  content: string;
  targetRelease: string;
  issues: JiraIssueSnapshot[];
  auditedAt?: string;
}
