import type { LaunchAuditReport } from '@launchtruth/types/audit.js';
import { useState } from 'react';

interface RovoMcpConsoleProps {
  report: LaunchAuditReport;
}

const STARTER_PROMPTS = [
  'Can we publish the CloudVault v3.0 Launch Brief tomorrow?',
  'Generate redline fixes for every Marketing/Pricing blocker.',
  'Inspect MCP tool payload for Cursor / Claude Studio.',
];

export function RovoMcpConsole({ report }: RovoMcpConsoleProps) {
  const [selectedPrompt, setSelectedPrompt] = useState(STARTER_PROMPTS[0] ?? '');

  const mcpOutput = {
    tool: 'audit-gtm-claims',
    verdict: report.verdict,
    truthScore: report.truthScore,
    blockers: report.findings.filter((f) => f.severity === 'blocker').map((f) => ({
      issueKey: f.issueKey ?? 'UNLINKED',
      reason: f.reason,
      redline: f.redline,
      suggestedRedline: f.suggestedRedline,
    })),
  };

  return (
    <section className="split-grid">
      <div className="card">
        <h2 style={{ marginBlockStart: 0, fontSize: '1.05rem' }}>LaunchTruth Guardian (Rovo Agent)</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBlockEnd: '0.9rem' }}>
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="btn btn-secondary"
              onClick={() => setSelectedPrompt(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
        <div className="issue-card" style={{ background: 'var(--bg)' }}>
          <strong>Prompt:</strong> {selectedPrompt}
          <hr style={{ inlineSize: '100%', border: 0, borderTop: '1px solid var(--border)' }} />
          <strong>Grounded Rovo Answer:</strong>
          <p style={{ margin: 0 }}>
            Release <strong>{report.targetRelease}</strong> verdict is{' '}
            <span className="pill" data-tone={report.verdict}>{report.verdict}</span>{' '}
            (Score {report.truthScore}/100).{' '}
            {report.findings.length === 0
              ? 'All parsed GTM claims match Jira and PR state. Safe to publish.'
              : `Hold publication and apply ${report.findings.length} citation-backed redline update(s) before GA.`}
          </p>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBlockStart: 0, fontSize: '1.05rem' }}>Atlassian MCP Output (rovo:mcp)</h2>
        <pre
          style={{
            margin: 0,
            padding: '0.75rem',
            background: '#091e42',
            color: '#e3fcef',
            borderRadius: '8px',
            overflow: 'auto',
            fontSize: '0.8rem',
          }}
        >
          {JSON.stringify(mcpOutput, null, 2)}
        </pre>
      </div>
    </section>
  );
}
