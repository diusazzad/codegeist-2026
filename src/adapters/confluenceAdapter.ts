import api, { route } from '@forge/api';

export interface ConfluencePagePayload {
  id: string;
  title: string;
  storageHtml: string;
}

/** Fetch Confluence page title and storage XHTML via REST API v2. */
export async function fetchConfluencePage(pageId: string): Promise<ConfluencePagePayload | null> {
  const safeId = pageId.trim();
  if (!/^\d+$/.test(safeId)) return null;

  const response = await api
    .asUser()
    .requestConfluence(route`/wiki/api/v2/pages/${safeId}?body-format=storage`);

  if (!response.ok) return null;

  const data = (await response.json()) as {
    id?: string;
    title?: string;
    body?: { storage?: { value?: string } };
  };

  return {
    id: data.id ?? safeId,
    title: data.title ?? 'Untitled Confluence Page',
    storageHtml: data.body?.storage?.value ?? '',
  };
}
