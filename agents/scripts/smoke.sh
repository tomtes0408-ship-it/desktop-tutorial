#!/usr/bin/env bash
# Tool-level smoke test for the whole swarm: no model and no credentials needed.
# Serves every agent under ./agents in one process and drives their tools over HTTP.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${PORT:-3199}"
BASE="http://127.0.0.1:$PORT"
LOG="$(mktemp)"

(cd hive && exec npx agent-sdk dev .. --port "$PORT") >"$LOG" 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null || true' EXIT

for _ in $(seq 1 60); do curl -fs "$BASE/" >/dev/null 2>&1 && break; sleep 1; done
curl -fs "$BASE/" >/dev/null || { cat "$LOG"; echo "server did not start"; exit 1; }

call() { curl -fs -X POST "$BASE/$1/v1/tools/$2" -H 'content-type: application/json' -d "{\"input\":$3}"; }
expect() { # expect <description> <python expression over r (the response)>
  python3 -c "import json,sys; r=json.load(sys.stdin); assert $2, r" || { echo "FAIL: $1"; exit 1; }
  echo "ok: $1"
}

TODAY=$(python3 -c 'import datetime,zoneinfo;print(datetime.datetime.now(zoneinfo.ZoneInfo("Asia/Jerusalem")).date())')

call student-coach add_task "{\"title\":\"smoke task\",\"category\":\"homework\",\"priority\":1,\"dueDate\":\"$TODAY\"}" \
  | expect "student-coach add_task" 'r["result"]["ok"]'
curl -s -X POST "$BASE/student-coach/v1/tools/add_task" -H 'content-type: application/json' \
  -d '{"input":{"title":"bad date","category":"homework","priority":2,"dueDate":"tomorrow"}}' \
  | expect "student-coach rejects a non YYYY-MM-DD date" 'r["ok"] is False'
call student-coach daily_briefing '{}' \
  | expect "daily_briefing uses Israel date" "r['result']['today']=='$TODAY' and r['result']['counts']['dueToday']>=1"
call life-ops add_event "{\"title\":\"smoke event\",\"startAt\":\"${TODAY}T10:00:00+02:00\"}" \
  | expect "life-ops add_event" 'r["result"]["ok"]'
call study-brief compose_brief '{"kind":"morning"}' \
  | expect "study-brief compose_brief" 'len(r["result"]["sections"])==4'
call hive list_swarm '{}' \
  | expect "hive list_swarm" 'r["result"]["total"]>=3'
call hive dispatch_task '{"agentId":"student-coach","task":"briefing","toolName":"daily_briefing"}' \
  | expect "hive -> student-coach direct tool" 'r["result"]["dispatch"]["status"]=="completed" and "smoke task" in r["result"]["dispatch"]["reply"]'
call hive dispatch_task '{"agentId":"life-ops","task":"events","toolName":"list_events"}' \
  | expect "hive -> life-ops direct tool" '"smoke event" in r["result"]["dispatch"]["reply"]'
call hive dispatch_task '{"agentId":"nobody","task":"hello"}' \
  | expect "hive rejects unknown agent" 'r["result"]["error"]=="unknown_agent"'
call hive dispatch_status '{}' \
  | expect "hive dispatch_status history" 'len(r["result"]["dispatches"])>=2'
echo "swarm smoke passed"
