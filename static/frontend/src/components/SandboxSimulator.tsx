import type { JiraIssueSnapshot, PricingTier } from '@launchtruth/types/claim.js';

interface SandboxSimulatorProps {
  pageTitle: string;
  content: string;
  issues: JiraIssueSnapshot[];
  onContentChange: (nextContent: string) => void;
  onUpdateIssue: (key: string, patch: Partial<JiraIssueSnapshot>) => void;
}

export function SandboxSimulator({
  pageTitle,
  content,
  issues,
  onContentChange,
  onUpdateIssue,
}: SandboxSimulatorProps) {
  return (
    <section className="split-grid">
      <div className="card">
        <label htmlFor="gtm-copy-editor" style={{ display: 'block', fontWeight: 700, marginBlockEnd: '0.5rem' }}>
          Live Confluence Launch Copy ({pageTitle})
        </label>
        <textarea
          id="gtm-copy-editor"
          className="editor-area"
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
        />
        <p style={{ marginBlockEnd: 0, color: 'var(--muted)', fontSize: '0.84rem' }}>
          Edit any line live (SLA %, latency ms, v3.0, Starter/Pro/Enterprise tier, or Jira key) to see deterministic re-scoring immediately.
        </p>
      </div>

      <div className="card" style={{ display: 'grid', gap: '0.65rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Jira &amp; Teamwork Graph Simulator</h2>
        {issues.map((issue) => (
          <div key={issue.key} className="issue-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <strong>{issue.key}: {issue.summary}</strong>
              <span className="pill" data-tone={issue.status === 'Done' ? 'GO' : 'HOLD'}>{issue.status}</span>
            </div>
            <div className="issue-controls">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  onUpdateIssue(issue.key, {
                    status: issue.status === 'Done' ? 'Backlog' : 'Done',
                    fixVersion: 'v3.0',
                    deferredTo: undefined,
                  })
                }
              >
                {issue.status === 'Done' ? 'Defer / Reopen' : 'Mark Done in v3.0'}
              </button>
              <label style={{ fontSize: '0.82rem' }}>
                Tier:{' '}
                <select
                  value={issue.allowedTier ?? 'pro'}
                  onChange={(e) => onUpdateIssue(issue.key, { allowedTier: e.target.value as PricingTier })}
                >
                  <option value="starter">starter</option>
                  <option value="pro">pro</option>
                  <option value="enterprise">enterprise</option>
                </select>
              </label>
              {issue.devArtifacts.openPrCount > 0 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    onUpdateIssue(issue.key, {
                      status: 'Done',
                      devArtifacts: { openPrCount: 0, mergedPrCount: issue.devArtifacts.mergedPrCount + 1, openPrUrls: [] },
                    })
                  }
                >
                  Merge Open PR ({issue.devArtifacts.openPrCount})
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
