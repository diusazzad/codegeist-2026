import { describe, expect, it } from 'vitest';
import { mapRawJiraIssue } from '../../src/adapters/jiraFieldParser.js';
import { handler as rovoHandler } from '../../src/handlers/rovoActions.js';

describe('mapRawJiraIssue & rovoActions', () => {
  it('parses fixVersion, enterprise tier label, SLA, latency, and deferredTo metadata', () => {
    const mapped = mapRawJiraIssue(
      {
        key: 'vault-104',
        fields: {
          summary: 'Enterprise Audit Stream',
          status: { name: 'Done' },
          fixVersions: [{ name: 'v3.0' }],
          labels: ['tier:enterprise-only'],
          description: 'Specs: SLA: 99.9%, latency: 300ms, deferredTo: v3.1',
        },
      },
      { openPrCount: 1, mergedPrCount: 2, openPrUrls: ['https://bitbucket.org/pr/1'] },
    );

    expect(mapped).toMatchObject({
      key: 'VAULT-104',
      status: 'Done',
      fixVersion: 'v3.0',
      deferredTo: 'v3.1',
      allowedTier: 'enterprise',
      slaPct: 99.9,
      latencyMs: 300,
    });
    expect(mapped.devArtifacts.openPrCount).toBe(1);
  });

  it('executes Rovo / MCP action handler deterministically for CloudVault demo and custom text', async () => {
    const demoRes = await rovoHandler({ actionKey: 'get-case-study-action' });
    expect(demoRes.verdict).toBe('BLOCKED');
    expect(demoRes.sourceMode).toBe('cloudvault-reference-case-study');

    const customRes = await rovoHandler({
      actionKey: 'audit-gtm-claims-action',
      inputs: {
        pageTitle: 'Clean Blog',
        content: 'Key Rotation ships in v3.0 on Pro plan (VAULT-101)',
        targetRelease: 'v3.0',
      },
    });
    expect(customRes.verdict).toBe('GO');
    expect(customRes.truthScore).toBe(100);
  });
});
