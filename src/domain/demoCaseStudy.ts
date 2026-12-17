import type { JiraIssueSnapshot } from '../types/claim.js';

export const CLOUDVAULT_RELEASE = 'v3.0';

export const CLOUDVAULT_LAUNCH_PAGE = {
  title: 'CloudVault v3.0 Launch Brief & Pricing Matrix',
  content: [
    '- Multi-Region Key Rotation ships in v3.0 for Pro plan customers (VAULT-101).',
    '- Automated SOC2 Evidence Export ships in v3.0 for all teams (VAULT-102).',
    '- Enterprise Audit Stream guarantees 99.99% uptime SLA and 150ms p95 streaming latency (VAULT-104).',
    '- SAML SSO authentication is included free in the Starter plan (VAULT-105).',
    '- Zero-Drop Webhook Retry Engine is live for GA launch in v3.0 (VAULT-106).',
  ].join('\n'),
};

export const CLOUDVAULT_JIRA_ISSUES: JiraIssueSnapshot[] = [
  {
    key: 'VAULT-101',
    summary: 'Multi-Region KMS Key Rotation',
    status: 'Done',
    fixVersion: 'v3.0',
    allowedTier: 'pro',
    devArtifacts: { openPrCount: 0, mergedPrCount: 2, openPrUrls: [] },
  },
  {
    key: 'VAULT-102',
    summary: 'Automated SOC2 Evidence Exporter',
    status: 'Backlog',
    fixVersion: 'v3.1',
    deferredTo: 'v3.1',
    allowedTier: 'enterprise',
    devArtifacts: { openPrCount: 0, mergedPrCount: 0, openPrUrls: [] },
  },
  {
    key: 'VAULT-104',
    summary: 'Enterprise Audit Log Streamer',
    status: 'Done',
    fixVersion: 'v3.0',
    allowedTier: 'enterprise',
    slaPct: 99.9,
    latencyMs: 300,
    devArtifacts: { openPrCount: 0, mergedPrCount: 3, openPrUrls: [] },
  },
  {
    key: 'VAULT-105',
    summary: 'SAML 2.0 Single Sign-On Provider',
    status: 'In Review',
    fixVersion: 'v3.0',
    allowedTier: 'enterprise',
    devArtifacts: { openPrCount: 0, mergedPrCount: 1, openPrUrls: [] },
  },
  {
    key: 'VAULT-106',
    summary: 'Webhook Exponential Retry Engine',
    status: 'Ready for Release',
    fixVersion: 'v3.0',
    allowedTier: 'pro',
    devArtifacts: {
      openPrCount: 1,
      mergedPrCount: 1,
      openPrUrls: ['https://bitbucket.org/cloudvault/core/pull-requests/418'],
    },
  },
];
