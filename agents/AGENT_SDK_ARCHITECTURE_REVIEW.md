# Agent SDK architecture review — swarm

Date: 2026-12-17 (Asia/Jerusalem). Source audit of `agents/{hive,student-coach,study-brief,life-ops}`. No secret values.

## Inventory

| Agent | Tools | Peers | Schedules | Evals | SDK |
| --- | --- | --- | --- | --- | --- |
| hive | list/register/unregister, dispatch_task/status, swarm_briefing | student-coach, study-brief, life-ops | — | smoke | 0.8.0 |
| student-coach | add/list/update/delete task, deadlines, daily_briefing | — | — | smoke | 0.8.0 |
| study-brief | compose/save/list reports | student-coach, life-ops | morning/evening | smoke | 0.8.0 |
| life-ops | add/list/delete event & note | — | — | smoke | 0.8.0 |

`agent-sdk validate --dir ./agents`: ok. `agents/scripts/smoke.sh`: ok. Hosted deployments: none found for these slugs.

## Findings (ranked)

1. **P1 — Not deployed.** Peers and schedules only work together under multi-agent `dev`/`serve` or after four hosted deploys on one team. Until then, production value is local-only.
2. **P2 — No Slack / real calendar MCP.** Domain data is `host.kv` only. Fine for bring-up; not a replacement for Google Calendar/Gmail.
3. **P2 — Model evals are smoke-only.** Tool smoke CI covers the swarm path without a model. Model-turn evals still need a Cursor credential and are not run in Actions.
4. **P3 — OTEL default changed in 0.8.0.** Upgrade is safe if nothing queries legacy `agent_sdk.*` span names. Set `AGENT_SDK_OTEL_SEMCONV=legacy` only if dashboards still expect the old format.
5. **P3 — External registry agents cannot be asked live** without a peer connection file. `dispatch_task` correctly refuses with a clear error.

## What improved in this pass

- Bumped all four projects to `@grok/agent-sdk@0.8.0`.
- Added `delete_task`, `delete_event`, `delete_note` and smoke coverage for delete paths.
- Documented current health and next human gates in `README.md`.

## Recommended next levers (need you)

1. Approve deploy of `hive`, `student-coach`, `study-brief`, `life-ops` on the same Cursor team.
2. Slack for `hive` only (single user-facing surface).
3. Optional: Cursor-account MCP for calendar once OAuth is available.
