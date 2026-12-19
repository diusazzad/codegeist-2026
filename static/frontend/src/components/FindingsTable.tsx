import type { DriftFinding } from '@launchtruth/types/audit.js';
import { CopyButton } from './CopyButton.js';

interface FindingsTableProps {
  findings: DriftFinding[];
}

export function FindingsTable({ findings }: FindingsTableProps) {
  if (findings.length === 0) {
    return (
      <section className="card">
        <p>Zero launch drift findings. Every parsed GTM claim matches shipped Jira &amp; PR state.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="findings-caption">
        <table>
          <caption id="findings-caption">Deterministic Launch Drift Findings ({findings.length})</caption>
          <thead>
            <tr>
              <th scope="col">Jira / Line</th>
              <th scope="col">Severity</th>
              <th scope="col">Drift Trap</th>
              <th scope="col">Claimed vs. Jira Reality</th>
              <th scope="col">Recommended Redline Copy</th>
            </tr>
          </thead>
          <tbody>
            {findings.map((finding, idx) => (
              <tr key={`${finding.claimId}-${finding.reason}-${idx}`}>
                <th scope="row">
                  <div>{finding.issueKey ?? 'UNLINKED'}</div>
                  <small>Line {finding.lineNumber}</small>
                </th>
                <td data-label="Severity">
                  <span className="pill" data-tone={finding.severity}>
                    {finding.severity}
                  </span>
                  <div><small>{finding.reason}</small></div>
                </td>
                <td data-label="Drift Trap">{finding.summary}</td>
                <td data-label="GTM Claim vs. Jira Reality">
                  <div><strong>GTM Claim:</strong> {finding.expectedValue}</div>
                  <div><strong>Jira Reality:</strong> {finding.actualValue}</div>
                </td>
                <td data-label="Recommended Redline">
                  <div style={{ marginBlockEnd: '0.4rem' }}>{finding.redline}</div>
                  <div style={{ fontSize: '0.82rem', marginBlockEnd: '0.4rem', padding: '0.35rem 0.5rem', background: 'var(--bg)', borderRadius: '6px' }}>
                    <div style={{ color: '#ae2e24', textDecoration: 'line-through' }}>- {finding.suggestedRedline.before}</div>
                    <div style={{ color: '#216e4e', fontWeight: 600 }}>+ {finding.suggestedRedline.after}</div>
                  </div>
                  <CopyButton
                    text={finding.suggestedRedline.after}
                    ariaLabel={`Copy redline fix for ${finding.issueKey ?? `line ${finding.lineNumber}`}`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
