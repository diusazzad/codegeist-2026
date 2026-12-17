import type { LaunchAuditReport } from '@launchtruth/types/audit.js';

interface BylinePreviewProps {
  report: LaunchAuditReport;
  onOpenHub: () => void;
}

export function BylinePreview({ report, onOpenHub }: BylinePreviewProps) {
  const blockers = report.findings.filter((f) => f.severity === 'blocker');
  const warnings = report.findings.filter((f) => f.severity === 'warning');

  return (
    <section className="card byline-frame" aria-label="Confluence content byline popup">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <span className="pill" data-tone={report.verdict}>
          LaunchTruth: {report.verdict}
        </span>
        <strong>{report.truthScore}/100</strong>
      </div>
      <h2 style={{ marginBlock: '0.75rem 0.25rem', fontSize: '1.05rem' }}>{report.pageTitle}</h2>
      <p style={{ marginBlockStart: 0, color: 'var(--muted)', fontSize: '0.88rem' }}>
        Release <strong>{report.targetRelease}</strong> · {report.cleanClaimCount}/{report.totalClaims} claims verified clean
      </p>
      <p style={{ fontSize: '0.9rem' }}>
        {blockers.length} blocker(s), {warnings.length} warning(s) detected against Jira &amp; Teamwork Graph.
      </p>
      <ul style={{ paddingInlineStart: '1.2rem', fontSize: '0.86rem' }}>
        {report.findings.slice(0, 3).map((f, i) => (
          <li key={`${f.claimId}-${i}`} style={{ marginBlockEnd: '0.4rem' }}>
            <strong>{f.issueKey ?? 'GTM'}:</strong> {f.summary}
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-primary" onClick={onOpenHub}>
        Open Full GTM Launch Hub
      </button>
    </section>
  );
}
