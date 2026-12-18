import type { LaunchAuditReport } from '@launchtruth/types/audit.js';
import type { JiraIssueSnapshot } from '@launchtruth/types/claim.js';
import { useEffect, useState } from 'react';
import {
  type BridgeRuntimeMode,
  detectRuntimeMode,
  executeAudit,
  getInitialDemoState,
} from './bridgeClient.js';
import { BylinePreview } from './components/BylinePreview.js';
import { FindingsTable } from './components/FindingsTable.js';
import { RovoMcpConsole } from './components/RovoMcpConsole.js';
import { SandboxSimulator } from './components/SandboxSimulator.js';

type SurfaceView = 'hub' | 'byline' | 'sandbox' | 'rovo';

const INITIAL_DEMO = getInitialDemoState();

export function App() {
  const [mode, setMode] = useState<BridgeRuntimeMode>('local-sandbox');
  const [viewTab, setViewTab] = useState<SurfaceView>('hub');
  const [pageTitle, setPageTitle] = useState(INITIAL_DEMO.pageTitle);
  const [content, setContent] = useState(INITIAL_DEMO.content);
  const [targetRelease, setTargetRelease] = useState(INITIAL_DEMO.targetRelease);
  const [issues, setIssues] = useState<JiraIssueSnapshot[]>(INITIAL_DEMO.issues);
  const [report, setReport] = useState<LaunchAuditReport | null>(null);

  useEffect(() => {
    detectRuntimeMode().then(setMode);
  }, []);

  useEffect(() => {
    let active = true;
    executeAudit(mode, { pageTitle, content, targetRelease, issues }).then((next) => {
      if (active) setReport(next);
    });
    return () => {
      active = false;
    };
  }, [mode, pageTitle, content, targetRelease, issues]);

  function handleResetDemo() {
    const fresh = getInitialDemoState();
    setPageTitle(fresh.pageTitle);
    setContent(fresh.content);
    setTargetRelease(fresh.targetRelease);
    setIssues(fresh.issues);
  }

  function handleFixAllReady() {
    setContent('- Multi-Region Key Rotation ships in v3.0 for Pro plan customers (VAULT-101).');
    setIssues((prev) => prev.map((i) => ({
      ...i,
      status: 'Done',
      fixVersion: 'v3.0',
      deferredTo: undefined,
      devArtifacts: { openPrCount: 0, mergedPrCount: i.devArtifacts.mergedPrCount, openPrUrls: [] },
    })));
  }

  function handleUpdateIssue(key: string, patch: Partial<JiraIssueSnapshot>) {
    setIssues((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand-group">
          <h1>LaunchTruth — GTM &amp; Release Claim Parity Guard</h1>
          <p className="brand-sub">
            Runtime: <strong>{mode === 'atlassian-cloud' ? 'Atlassian Forge Cloud' : 'Local Sandbox Preview'}</strong> · Target Release {targetRelease}
          </p>
        </div>
        <div className="top-actions">
          <button type="button" className="btn btn-primary" onClick={handleResetDemo}>
            Load CloudVault v3.0 Demo
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleFixAllReady}>
            Simulate Clean GO Release
          </button>
        </div>
      </header>

      <nav className="surface-nav" aria-label="Surface views">
        {(
          [
            ['hub', 'Confluence GTM Hub'],
            ['byline', 'Confluence Byline Popup'],
            ['sandbox', 'Live Copy & Jira Simulator'],
            ['rovo', 'Rovo Agent & Atlassian MCP'],
          ] as Array<[SurfaceView, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="nav-tab"
            aria-current={viewTab === id ? 'page' : undefined}
            onClick={() => setViewTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main style={{ display: 'grid', gap: '1rem' }}>
        {report && (
          <section className="card verdict-banner" data-verdict={report.verdict} aria-label="Launch readiness verdict">
            <div>
              <p className="metric-label">Launch Gate Verdict</p>
              <div style={{ marginBlockStart: '0.35rem' }}>
                <span className="pill" data-tone={report.verdict}>{report.verdict}</span>
              </div>
            </div>
            <div>
              <p className="metric-label">Truth Score</p>
              <p className="metric-value">{report.truthScore}/100</p>
            </div>
            <div>
              <p className="metric-label">Claims Verified</p>
              <p className="metric-value">{report.cleanClaimCount}/{report.totalClaims}</p>
            </div>
            <div>
              <p className="metric-label">Drift Traps Caught</p>
              <p className="metric-value">{report.findings.length}</p>
            </div>
          </section>
        )}

        {report && viewTab === 'hub' && <FindingsTable findings={report.findings} />}
        {report && viewTab === 'byline' && (
          <BylinePreview report={report} onOpenHub={() => setViewTab('hub')} />
        )}
        {viewTab === 'sandbox' && (
          <SandboxSimulator
            pageTitle={pageTitle}
            content={content}
            issues={issues}
            onContentChange={setContent}
            onUpdateIssue={handleUpdateIssue}
          />
        )}
        {report && viewTab === 'rovo' && <RovoMcpConsole report={report} />}
      </main>
    </div>
  );
}
