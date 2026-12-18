import { describe, expect, it } from 'vitest';
import {
  detectRuntimeMode,
  executeAudit,
  getInitialDemoState,
} from '../../static/frontend/src/bridgeClient.js';

describe('bridgeClient outside Atlassian host', () => {
  it('resolves cleanly to local-sandbox without throwing BridgeAPIError', async () => {
    const mode = await detectRuntimeMode();
    expect(mode).toBe('local-sandbox');

    const demo = getInitialDemoState();
    const report = await executeAudit(mode, demo);
    expect(report.verdict).toBe('BLOCKED');
    expect(report.truthScore).toBe(0);
    expect(report.findings.length).toBeGreaterThanOrEqual(5);
  });
});
