import {
  CLOUDVAULT_JIRA_ISSUES,
  CLOUDVAULT_LAUNCH_PAGE,
  CLOUDVAULT_RELEASE,
} from '../domain/demoCaseStudy.js';
import { runLaunchAudit } from '../services/auditRunner.js';

interface RovoActionEvent {
  actionKey?: string;
  inputs?: {
    pageTitle?: string;
    content?: string;
    targetRelease?: string;
  };
}

/** Deterministic Rovo Agent, Rovo Skill, and Atlassian MCP tool dispatcher. */
export async function handler(event: RovoActionEvent) {
  const inputs = event.inputs ?? {};
  const isCaseStudyOnly = event.actionKey === 'get-case-study-action' || !inputs.content;

  const pageTitle = isCaseStudyOnly ? CLOUDVAULT_LAUNCH_PAGE.title : inputs.pageTitle ?? 'GTM Draft';
  const content = isCaseStudyOnly ? CLOUDVAULT_LAUNCH_PAGE.content : inputs.content ?? '';
  const targetRelease = inputs.targetRelease?.trim() || CLOUDVAULT_RELEASE;

  const report = runLaunchAudit({
    pageTitle,
    content,
    targetRelease,
    issues: CLOUDVAULT_JIRA_ISSUES,
  });

  return {
    ...report,
    sourceMode: isCaseStudyOnly ? 'cloudvault-reference-case-study' : 'custom-gtm-copy',
  };
}
