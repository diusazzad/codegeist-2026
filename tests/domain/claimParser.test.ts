import { describe, expect, it } from 'vitest';
import { parseGtmClaims } from '../../src/domain/claimParser.js';

describe('parseGtmClaims', () => {
  it('returns empty array for blank content', () => {
    expect(parseGtmClaims('Launch Blog', '   \n\t  ', 'v3.0')).toEqual([]);
  });

  it('extracts Jira keys, SLA percentage, decimal latency, release, and tier cleanly', () => {
    const markdown = [
      '<p>- Enterprise Audit guarantees 99.99% uptime SLA at 12.5ms p95 in v3.0 (VAULT-104).</p>',
      '| SAML SSO | Starter plan | VAULT-105 |',
    ].join('\n');

    const claims = parseGtmClaims('Launch Brief', markdown, 'v3.0');
    expect(claims).toHaveLength(2);
    expect(claims[0]).toMatchObject({
      lineNumber: 1,
      issueKey: 'VAULT-104',
      claimedSlaPct: 99.99,
      claimedLatencyMs: 12.5,
      targetRelease: 'v3.0',
      claimedTier: 'enterprise',
    });
    expect(claims[1]).toMatchObject({
      lineNumber: 2,
      issueKey: 'VAULT-105',
      claimedTier: 'starter',
    });
  });

  it('preserves comparison operators inside XHTML tags and entities', () => {
    const xhtml = '<p>Latency < 150ms &amp; uptime > 99.9% SLA for VAULT-104</p>';
    const [claim] = parseGtmClaims('Specs', xhtml, 'v3.0');
    expect(claim?.claimedLatencyMs).toBe(150);
    expect(claim?.claimedSlaPct).toBe(99.9);
    expect(claim?.issueKey).toBe('VAULT-104');
  });

  it('avoids false starter/pro matches on "error-free" and "security team"', () => {
    const doc = [
      'Error-free auditing included in Enterprise plan (VAULT-104).',
      'Security team controls only in Enterprise tier (VAULT-105).',
    ].join('\n');
    const claims = parseGtmClaims('Enterprise', doc, 'v3.0');
    expect(claims.map((c) => c.claimedTier)).toEqual(['enterprise', 'enterprise']);
  });

  it('skips technical acronyms like AES-256, splits multi-key lines, and picks target release', () => {
    const line = 'AES-256 and SHA-256 keys upgraded from v2.0 to v3.0 across VAULT-101 and VAULT-102';
    const claims = parseGtmClaims('🚀', line, 'v3.0');
    expect(claims).toHaveLength(2);
    expect(claims[0]).toMatchObject({ id: 'page-L1-1', issueKey: 'VAULT-101', targetRelease: 'v3.0' });
    expect(claims[1]).toMatchObject({ id: 'page-L1-2', issueKey: 'VAULT-102', targetRelease: 'v3.0' });
  });

  it('ignores generic prose without verifiable signals', () => {
    expect(parseGtmClaims('Notes', 'We grew 40% faster this quarter.', 'v3.0')).toEqual([]);
  });
});
