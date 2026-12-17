import api from '@forge/api';
import type { DevArtifactStatus } from '../types/claim.js';

const DEV_ARTIFACTS_QUERY = `
  query LaunchTruthDevArtifacts($issueAri: ID!) {
    teamworkGraph {
      jiraWorkItemDevelopmentArtifacts(id: $issueAri) {
        nodes {
          type
          state
          url
        }
      }
    }
  }
`;

interface ArtifactNode {
  type?: string;
  state?: string;
  url?: string;
}

const EMPTY_ARTIFACTS: DevArtifactStatus = {
  openPrCount: 0,
  mergedPrCount: 0,
  openPrUrls: [],
};

/** Query curated Atlassian Teamwork Graph PR artifacts safely; fail open to empty if unlinked. */
export async function fetchIssueDevArtifacts(
  issueKey: string,
  cloudId?: string,
): Promise<DevArtifactStatus> {
  if (!cloudId || !/^[A-Z]{2,10}-\d+$/i.test(issueKey)) return EMPTY_ARTIFACTS;

  const issueAri = `ari:cloud:jira:${cloudId}:issue/${issueKey.trim().toUpperCase()}`;
  try {
    const response = await api.asUser().requestTeamworkGraph(DEV_ARTIFACTS_QUERY, { issueAri });
    if (!response.ok) return EMPTY_ARTIFACTS;

    const payload = (await response.json()) as {
      data?: { teamworkGraph?: { jiraWorkItemDevelopmentArtifacts?: { nodes?: ArtifactNode[] } } };
    };
    const nodes = payload.data?.teamworkGraph?.jiraWorkItemDevelopmentArtifacts?.nodes ?? [];
    const prs = nodes.filter((n) => (n.type ?? '').toLowerCase().includes('pull'));
    const openPrs = prs.filter((n) => (n.state ?? '').toUpperCase() === 'OPEN');
    const mergedCount = prs.filter((n) => (n.state ?? '').toUpperCase() === 'MERGED').length;

    return {
      openPrCount: openPrs.length,
      mergedPrCount: mergedCount,
      openPrUrls: openPrs.map((n) => n.url).filter((u): u is string => Boolean(u)),
    };
  } catch {
    return EMPTY_ARTIFACTS;
  }
}
