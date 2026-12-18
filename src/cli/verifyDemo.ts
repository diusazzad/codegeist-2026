import {
  CLOUDVAULT_JIRA_ISSUES,
  CLOUDVAULT_LAUNCH_PAGE,
  CLOUDVAULT_RELEASE,
} from '../domain/demoCaseStudy.js';
import { runLaunchAudit } from '../services/auditRunner.js';

function getCustomClaimArg(argv: string[]): string | undefined {
  const flagIndex = argv.indexOf('--claim');
  if (flagIndex === -1) return undefined;
  return argv.slice(flagIndex + 1).join(' ').trim() || undefined;
}

function main(): void {
  const customClaim = getCustomClaimArg(process.argv.slice(2));
  const pageTitle = customClaim ? 'Custom Manual GTM Claim' : CLOUDVAULT_LAUNCH_PAGE.title;
  const content = customClaim ?? CLOUDVAULT_LAUNCH_PAGE.content;

  const report = runLaunchAudit({
    pageTitle,
    content,
    targetRelease: CLOUDVAULT_RELEASE,
    issues: CLOUDVAULT_JIRA_ISSUES,
  });

  console.log(`\n=== LaunchTruth Audit: ${report.pageTitle} (${report.targetRelease}) ===`);
  console.log(`Verdict: ${report.verdict} | Truth Score: ${report.truthScore}/100`);
  console.log(`Claims Parsed: ${report.totalClaims} | Clean: ${report.cleanClaimCount} | Findings: ${report.findings.length}\n`);

  for (const finding of report.findings) {
    console.log(`[${finding.severity.toUpperCase()}] ${finding.reason} (Line ${finding.lineNumber}, ${finding.issueKey ?? 'NO-KEY'})`);
    console.log(`  Summary : ${finding.summary}`);
    console.log(`  GTM Claim: ${finding.expectedValue} | Jira Reality: ${finding.actualValue}`);
    console.log(`  Redline : ${finding.redline}\n`);
  }
}

main();
