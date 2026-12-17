import api, { route } from '@forge/api';
import type { JiraIssueSnapshot } from '../types/claim.js';
import { mapRawJiraIssue, type RawJiraIssue } from './jiraFieldParser.js';
import { fetchIssueDevArtifacts } from './teamworkGraphAdapter.js';

const VALID_KEY_RE = /^[A-Z]{2,10}-\d+$/;

/** Fetch Jira snapshots and Teamwork Graph PR state for specific keys. */
export async function fetchJiraIssuesByKeys(
  keys: string[],
  cloudId?: string,
): Promise<JiraIssueSnapshot[]> {
  const cleanKeys = [...new Set(keys.map((k) => k.trim().toUpperCase()))].filter((k) =>
    VALID_KEY_RE.test(k),
  );
  if (cleanKeys.length === 0) return [];

  const jql = `issuekey in (${cleanKeys.join(',')})`;
  const response = await api
    .asUser()
    .requestJira(
      route`/rest/api/3/search/jql?jql=${jql}&maxResults=50&fields=summary,status,fixVersions,labels,description`,
    );

  if (!response.ok) return [];
  const data = (await response.json()) as { issues?: RawJiraIssue[] };
  const rawIssues = data.issues ?? [];

  return Promise.all(
    rawIssues.map(async (raw) => {
      const artifacts = await fetchIssueDevArtifacts(raw.key, cloudId);
      return mapRawJiraIssue(raw, artifacts);
    }),
  );
}
