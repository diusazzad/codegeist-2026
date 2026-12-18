import type { DevArtifactStatus, JiraIssueSnapshot, PricingTier } from '../types/claim.js';

export interface RawJiraIssue {
  key: string;
  fields?: {
    summary?: string;
    status?: { name?: string };
    fixVersions?: Array<{ name?: string }>;
    labels?: string[];
    description?: unknown;
  };
}

const SLA_META_RE = /\bsla\s*[:=]\s*(\d{2,3}(?:\.\d{1,4})?)%/i;
const LATENCY_META_RE = /\blatency\s*[:=]\s*(\d{1,5}(?:\.\d+)?)\s*ms\b/i;
const DEFERRED_META_RE = /\bdeferredTo\s*[:=]\s*(v\d+\.\d+(?:\.\d+)?)\b/i;

function extractDescriptionText(description: unknown): string {
  if (typeof description === 'string') return description;
  if (!description || typeof description !== 'object') return '';
  return JSON.stringify(description);
}

function resolveTierFromLabels(labels: string[], desc: string): PricingTier | undefined {
  const joined = `${labels.join(' ')} ${desc}`.toLowerCase();
  if (joined.includes('tier:enterprise') || joined.includes('enterprise-only')) return 'enterprise';
  if (joined.includes('tier:pro')) return 'pro';
  if (joined.includes('tier:starter')) return 'starter';
  return undefined;
}

/** Convert raw Jira REST v3 issue JSON into deterministic LaunchTruth snapshot. */
export function mapRawJiraIssue(
  raw: RawJiraIssue,
  devArtifacts: DevArtifactStatus = { openPrCount: 0, mergedPrCount: 0, openPrUrls: [] },
): JiraIssueSnapshot {
  const fields = raw.fields ?? {};
  const labels = fields.labels ?? [];
  const desc = extractDescriptionText(fields.description);
  const slaMatch = desc.match(SLA_META_RE)?.[1];
  const latencyMatch = desc.match(LATENCY_META_RE)?.[1];
  const deferredMatch = desc.match(DEFERRED_META_RE)?.[1];
  const fixVersion = fields.fixVersions?.[0]?.name?.trim();

  return {
    key: raw.key.trim().toUpperCase(),
    summary: fields.summary?.trim() || 'Untitled Jira issue',
    status: fields.status?.name?.trim() || 'To Do',
    fixVersion,
    deferredTo: deferredMatch,
    allowedTier: resolveTierFromLabels(labels, desc),
    slaPct: slaMatch ? Number.parseFloat(slaMatch) : undefined,
    latencyMs: latencyMatch ? Number.parseFloat(latencyMatch) : undefined,
    devArtifacts,
  };
}
