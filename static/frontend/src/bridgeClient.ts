import {
  CLOUDVAULT_JIRA_ISSUES,
  CLOUDVAULT_LAUNCH_PAGE,
  CLOUDVAULT_RELEASE,
} from '@launchtruth/domain/demoCaseStudy.js';
import { runLaunchAudit } from '@launchtruth/services/auditRunner.js';
import type { LaunchAuditReport } from '@launchtruth/types/audit.js';
import type { JiraIssueSnapshot } from '@launchtruth/types/claim.js';

export type BridgeRuntimeMode = 'atlassian-cloud' | 'local-sandbox';

export interface AuditRunParams {
  pageTitle: string;
  content: string;
  targetRelease: string;
  issues: JiraIssueSnapshot[];
  useDemo?: boolean;
}

function hasForgeBridgeHost(): boolean {
  const bridge = (globalThis as { __bridge?: { callBridge?: unknown } }).__bridge;
  return Boolean(bridge?.callBridge);
}

export async function detectRuntimeMode(): Promise<BridgeRuntimeMode> {
  if (!hasForgeBridgeHost()) return 'local-sandbox';

  try {
    const { view } = await import('@forge/bridge');
    const ctx = await Promise.race([
      view.getContext(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 500)),
    ]);
    return ctx ? 'atlassian-cloud' : 'local-sandbox';
  } catch {
    return 'local-sandbox';
  }
}

export async function executeAudit(
  mode: BridgeRuntimeMode,
  params: AuditRunParams,
): Promise<LaunchAuditReport> {
  if (mode === 'atlassian-cloud' && hasForgeBridgeHost()) {
    try {
      const { invoke } = await import('@forge/bridge');
      const response = await invoke<LaunchAuditReport>('runAudit', { ...params });
      const report =
        response && typeof response === 'object' && 'body' in response
          ? response.body
          : response;
      if (report && 'truthScore' in report) return report;
    } catch {
      return runLaunchAudit(params);
    }
  }
  return runLaunchAudit(params);
}

export function getInitialDemoState() {
  return {
    pageTitle: CLOUDVAULT_LAUNCH_PAGE.title,
    content: CLOUDVAULT_LAUNCH_PAGE.content,
    targetRelease: CLOUDVAULT_RELEASE,
    issues: CLOUDVAULT_JIRA_ISSUES.map((issue) => ({
      ...issue,
      devArtifacts: { ...issue.devArtifacts, openPrUrls: [...issue.devArtifacts.openPrUrls] },
    })),
  };
}
