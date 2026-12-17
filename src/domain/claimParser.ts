import type { GtmClaim, PricingTier } from '../types/claim.js';

const JIRA_KEY_RE = /\b([A-Z]{2,10}-\d+)\b/g;
const ACRONYM_PREFIXES = new Set([
  'AES', 'SHA', 'RSA', 'UTF', 'ISO', 'RFC', 'SOC', 'TLS', 'SSL', 'HTTP', 'HMAC', 'MD', 'EC', 'S3',
]);
const SLA_BEFORE_RE = /(?:uptime|sla|availability)(?:\s+(?:of|is)\s+|\s*:\s*|\s+)(\d{2,3}(?:\.\d{1,4})?)%/i;
const SLA_AFTER_RE = /(\d{2,3}(?:\.\d{1,4})?)%\s*(?:uptime|sla|availability)\b/i;
const LATENCY_MS_RE = /\b(\d{1,5}(?:\.\d+)?)\s*ms\b/i;
const RELEASE_CONTEXT_RE = /\b(?:in|for|to|ships(?:\s+in)?|release|version)\s+(v\d+\.\d+(?:\.\d+)?)\b/i;
const RELEASE_BARE_RE = /\b(v\d+\.\d+(?:\.\d+)?)\b/i;
const REQUIRE_TIER_RE = /\b(?:requires|only\s+in|upgrade(?:\s+from\s+\w+)?\s+to)\s+(starter|pro|enterprise)\b/i;

const TIER_PATTERNS: Array<{ tier: PricingTier; pattern: RegExp }> = [
  { tier: 'starter', pattern: /(?<!-)\bfree\s+(?:in\s+(?:the\s+)?starter|plan|tier)\b|\bstarter\s*(?:plan|tier)?\b/i },
  { tier: 'pro', pattern: /\bpro\s*(?:plan|tier)?\b|\b(?:growth|team)\s+(?:plan|tier)\b/i },
  { tier: 'enterprise', pattern: /\benterprise\s*(?:plan|tier|only)?\b/i },
];

const ENTITLEMENT_HINT_RE = /\b(?:plan|tier|included|pricing|starter|pro|enterprise|only)\b/i;

function decodeHtmlAndStripTags(raw: string): string {
  return raw
    .replace(/<\/?[a-zA-Z!][a-zA-Z0-9:-]*(?:\s[^>]*)?\/?>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/^[\s\-*>|]+/, '')
    .replace(/\|+/g, ' ')
    .trim();
}

function extractCleanLines(content: string): Array<{ lineNumber: number; text: string }> {
  return content
    .split(/\r?\n/)
    .map((raw, idx) => ({ lineNumber: idx + 1, text: decodeHtmlAndStripTags(raw) }))
    .filter((row) => row.text.length > 0 && !/^-+$/.test(row.text));
}

function extractJiraKeys(line: string): string[] {
  const keys: string[] = [];
  for (const match of line.matchAll(JIRA_KEY_RE)) {
    const key = match[1]?.toUpperCase();
    const prefix = key?.split('-')[0];
    if (key && prefix && !ACRONYM_PREFIXES.has(prefix) && !keys.includes(key)) {
      keys.push(key);
    }
  }
  return keys;
}

function extractSlaPct(line: string): number | undefined {
  const match = line.match(SLA_AFTER_RE) ?? line.match(SLA_BEFORE_RE);
  const raw = match?.[1];
  if (!raw) return undefined;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) && value > 0 && value <= 100 ? value : undefined;
}

function extractLatencyMs(line: string): number | undefined {
  const raw = line.match(LATENCY_MS_RE)?.[1];
  if (!raw) return undefined;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

function extractClaimedTier(line: string): PricingTier | undefined {
  if (!ENTITLEMENT_HINT_RE.test(line)) return undefined;
  const required = line.match(REQUIRE_TIER_RE)?.[1]?.toLowerCase() as PricingTier | undefined;
  if (required) return required;
  for (const entry of TIER_PATTERNS) {
    if (entry.pattern.test(line)) return entry.tier;
  }
  return undefined;
}

function extractTargetRelease(line: string, defaultRelease?: string): string | undefined {
  const raw = line.match(RELEASE_CONTEXT_RE)?.[1] ?? line.match(RELEASE_BARE_RE)?.[1] ?? defaultRelease;
  const normalized = raw?.trim().toLowerCase();
  return normalized || undefined;
}

function parseLineToClaims(
  sourcePage: string,
  lineNumber: number,
  text: string,
  defaultRelease?: string,
): GtmClaim[] {
  const keys = extractJiraKeys(text);
  const claimedSlaPct = extractSlaPct(text);
  const claimedLatencyMs = extractLatencyMs(text);
  const claimedTier = extractClaimedTier(text);
  if (keys.length === 0 && !claimedSlaPct && !claimedLatencyMs && !claimedTier) return [];

  const slug = sourcePage.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page';
  const targetRelease = extractTargetRelease(text, defaultRelease);
  const keySlots: Array<string | undefined> = keys.length > 0 ? keys : [undefined];

  return keySlots.map((issueKey, index) => ({
    id: keys.length > 1 ? `${slug}-L${lineNumber}-${index + 1}` : `${slug}-L${lineNumber}`,
    sourcePage,
    lineNumber,
    rawText: text,
    issueKey,
    targetRelease,
    claimedTier,
    claimedSlaPct,
    claimedLatencyMs,
  }));
}

/** Deterministically parse verifiable GTM promises from Confluence launch copy. */
export function parseGtmClaims(
  sourcePage: string,
  content: string,
  defaultRelease?: string,
): GtmClaim[] {
  if (!content.trim()) return [];
  return extractCleanLines(content).flatMap((row) =>
    parseLineToClaims(sourcePage, row.lineNumber, row.text, defaultRelease),
  );
}
