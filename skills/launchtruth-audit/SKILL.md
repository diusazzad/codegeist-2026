---
name: launchtruth-audit
description: Verify Go-To-Market (GTM) launch blogs, pricing matrices, and sales battlecards in Confluence against live Jira issue statuses, SLA/latency targets, plan tiers, and Teamwork Graph pull request artifacts before public launch.
---

# LaunchTruth GTM Audit Skill

When a user asks whether a product launch page, changelog, or pricing table is safe to publish:
1. Run `audit-gtm-claims-action` with the Confluence page content (or page ID) and target release version (default `v3.0`).
2. Never summarize issues as ready if `verdict` is `BLOCKED` or `HOLD`.
3. Present exact Jira issue keys, expected Jira reality vs. claimed GTM copy, and concrete redline replacements for every finding.
