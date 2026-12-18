import { makeResolver, type Request } from '@forge/resolver';
import { fetchConfluencePage } from '../adapters/confluenceAdapter.js';
import { fetchJiraIssuesByKeys } from '../adapters/jiraAdapter.js';
import { parseGtmClaims } from '../domain/claimParser.js';
import {
  CLOUDVAULT_JIRA_ISSUES,
  CLOUDVAULT_LAUNCH_PAGE,
  CLOUDVAULT_RELEASE,
} from '../domain/demoCaseStudy.js';
import { runLaunchAudit } from '../services/auditRunner.js';
import type { JiraIssueSnapshot } from '../types/claim.js';

interface AuditRequestPayload {
  pageTitle?: string;
  content?: string;
  targetRelease?: string;
  issues?: JiraIssueSnapshot[];
  useDemo?: boolean;
}

type ResolverDefinitions = {
  getDemoData: () => {
    pageTitle: string;
    content: string;
    targetRelease: string;
    issues: JiraIssueSnapshot[];
  };
  runAudit: (payload: AuditRequestPayload) => ReturnType<typeof runLaunchAudit>;
};

function getDemoSnapshot() {
  return {
    pageTitle: CLOUDVAULT_LAUNCH_PAGE.title,
    content: CLOUDVAULT_LAUNCH_PAGE.content,
    targetRelease: CLOUDVAULT_RELEASE,
    issues: CLOUDVAULT_JIRA_ISSUES,
  };
}

async function handleRunAudit({ payload, context }: Request<AuditRequestPayload>) {
  const targetRelease = payload?.targetRelease?.trim() || CLOUDVAULT_RELEASE;

  if (payload?.useDemo || payload?.content !== undefined) {
    return runLaunchAudit({
      pageTitle: payload?.pageTitle?.trim() || CLOUDVAULT_LAUNCH_PAGE.title,
      content: payload?.content ?? CLOUDVAULT_LAUNCH_PAGE.content,
      targetRelease,
      issues: payload?.issues ?? CLOUDVAULT_JIRA_ISSUES,
    });
  }

  const contentId = String((context as { extension?: { content?: { id?: string } } })?.extension?.content?.id ?? '');
  const cloudId = String((context as { cloudId?: string })?.cloudId ?? '');
  const page = contentId ? await fetchConfluencePage(contentId) : null;

  if (!page) {
    return runLaunchAudit({ ...getDemoSnapshot(), targetRelease });
  }

  const parsed = parseGtmClaims(page.title, page.storageHtml, targetRelease);
  const keys = parsed.map((c) => c.issueKey).filter((k): k is string => Boolean(k));
  const liveIssues = await fetchJiraIssuesByKeys(keys, cloudId || undefined);

  return runLaunchAudit({
    pageTitle: page.title,
    content: page.storageHtml,
    targetRelease,
    issues: liveIssues,
  });
}

export const handler = makeResolver<ResolverDefinitions>({
  getDemoData: () => getDemoSnapshot(),
  runAudit: handleRunAudit,
});
