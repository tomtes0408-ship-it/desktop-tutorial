#!/usr/bin/env bash
# Tool-level smoke test for the whole swarm: no model and no credentials needed.
# Serves every agent under ./agents in one process and drives their tools over HTTP.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${PORT:-3199}"
BASE="http://127.0.0.1:$PORT"
LOG="$(mktemp)"

# Run the server in its own process group so cleanup also stops the node child of npx.
set -m
(cd hive && exec npx agent-sdk dev .. --port "$PORT") >"$LOG" 2>&1 &
SERVER=$!
set +m
trap 'kill -- -"$SERVER" 2>/dev/null || true' EXIT

if curl -fs "$BASE/" >/dev/null 2>&1 && ! kill -0 "$SERVER" 2>/dev/null; then
  echo "port $PORT is already in use; set PORT to a free port"; exit 1
fi

for _ in $(seq 1 60); do curl -fs "$BASE/" >/dev/null 2>&1 && break; sleep 1; done
curl -fs "$BASE/" >/dev/null || { cat "$LOG"; echo "server did not start"; exit 1; }

call() { curl -fs -X POST "$BASE/$1/v1/tools/$2" -H 'content-type: application/json' -d "{\"input\":$3}"; }
expect() { # expect <description> <python expression over r (the response)>
  python3 -c "import json,sys; r=json.load(sys.stdin); assert $2, r" || { echo "FAIL: $1"; exit 1; }
  echo "ok: $1"
}

# Dev storage persists between runs, so tag this run's records and check for the tag.
RUN="run-$(date +%s)-$$"
TODAY=$(python3 -c 'import datetime,zoneinfo;print(datetime.datetime.now(zoneinfo.ZoneInfo("Asia/Jerusalem")).date())')

call student-coach add_task "{\"title\":\"smoke task $RUN\",\"category\":\"homework\",\"priority\":1,\"dueDate\":\"$TODAY\"}" \
  | expect "student-coach add_task" 'r["result"]["ok"]'
curl -s -X POST "$BASE/student-coach/v1/tools/add_task" -H 'content-type: application/json' \
  -d '{"input":{"title":"bad date","category":"homework","priority":2,"dueDate":"tomorrow"}}' \
  | expect "student-coach rejects a non YYYY-MM-DD date" 'r["ok"] is False'
call student-coach daily_briefing '{}' \
  | expect "daily_briefing uses Israel date" "r['result']['today']=='$TODAY' and r['result']['counts']['dueToday']>=1"
call life-ops add_event "{\"title\":\"smoke event $RUN\",\"startAt\":\"${TODAY}T10:00:00+02:00\"}" \
  | expect "life-ops add_event" 'r["result"]["ok"]'
curl -s -X POST "$BASE/life-ops/v1/tools/add_event" -H 'content-type: application/json' \
  -d '{"input":{"title":"bad","startAt":"tomorrow 10am"}}' \
  | expect "life-ops rejects a non ISO-8601 startAt" 'r["ok"] is False'
call life-ops add_event "{\"title\":\"backwards\",\"startAt\":\"${TODAY}T12:00:00+02:00\",\"endAt\":\"${TODAY}T11:00:00+02:00\"}" \
  | expect "life-ops rejects endAt before startAt" 'r["result"]["error"]=="endAt_before_startAt"'
call life-ops add_event "{\"title\":\"old event $RUN\",\"startAt\":\"2026-01-01T10:00:00+02:00\"}" >/dev/null
call life-ops list_events "{\"fromDate\":\"$TODAY\",\"toDate\":\"$TODAY\"}" \
  | expect "list_events filters to today in Israel time" "[e['title'] for e in r['result']['events'] if '$RUN' in e['title']]==['smoke event $RUN'] and all(e['localDate']=='$TODAY' for e in r['result']['events'])"
call study-brief compose_brief '{"kind":"morning"}' \
  | expect "study-brief compose_brief" 'len(r["result"]["sections"])==4'
call hive list_swarm '{}' \
  | expect "hive list_swarm" 'r["result"]["total"]>=3'
call hive register_agent '{"id":"Critic","description":"tries to take a reviewer id"}' \
  | expect "register_agent refuses a reserved reviewer id" 'r["result"]["error"]=="id_reserved"'
call hive register_agent '{"id":"Student_Coach","description":"another spelling of a builtin"}' \
  | expect "register_agent refuses a builtin under another spelling" 'r["result"]["error"]=="id_conflicts_with_builtin"'
call hive dispatch_task '{"agentId":"Student_Coach","task":"briefing","toolName":"daily_briefing"}' \
  | expect "dispatch_task finds a peer under another spelling and stores its canonical id" "r['result']['dispatch']['status']=='completed' and r['result']['dispatch']['agentId']=='student-coach'"
DISP=$(call hive dispatch_task '{"agentId":"student-coach","task":"briefing","toolName":"daily_briefing"}')
echo "$DISP" | expect "hive -> student-coach direct tool" "r['result']['dispatch']['status']=='completed' and 'smoke task $RUN' in r['result']['dispatch']['reply']"
echo "$DISP" | expect "a peer answer starts as self-reported" "r['result']['dispatch']['verification']['state']=='self-reported'"
DISP_ID=$(echo "$DISP" | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"]["dispatch"]["id"])')
call hive review_dispatch "{\"id\":\"$DISP_ID\",\"verdict\":\"PASS\",\"reviewer\":\"student-coach\",\"checks\":[\"self check\"]}" \
  | expect "review_dispatch refuses self-review" 'r["result"]["error"]=="self_review_not_allowed"'
call hive review_dispatch "{\"id\":\"$DISP_ID\",\"verdict\":\"PASS\",\"reviewer\":\"Student_Coach\",\"checks\":[\"self check\"]}" \
  | expect "review_dispatch refuses self-review under another spelling" 'r["result"]["error"]=="self_review_not_allowed"'
call hive review_dispatch "{\"id\":\"$DISP_ID\",\"verdict\":\"PASS\",\"reviewer\":\"coach\",\"checks\":[\"self check\"]}" \
  | expect "review_dispatch refuses an unknown reviewer" 'r["result"]["error"]=="unknown_reviewer"'
call hive review_dispatch "{\"id\":\"$DISP_ID\",\"verdict\":\"PASS\",\"reviewer\":\"critic\",\"checks\":[\"counts recomputed\"]}" \
  | expect "review_dispatch records an independent PASS" "r['result']['dispatch']['verification']['state']=='pass' and r['result']['dispatch']['verification']['reviewer']=='critic'"
call hive decision_log '{"action":"decide","ruleId":"rule_missing","choice":"option A","rationale":"no rule yet here","reversalEvidence":"none yet"}' \
  | expect "decision_log refuses a decision without a rule" 'r["result"]["error"]=="rule_not_found"'
RULE_ID=$(call hive decision_log "{\"action\":\"rule\",\"topic\":\"smoke $RUN\",\"rule\":\"pick the option with more paid commitments\"}" \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"]["rule"]["id"])')
call hive decision_log "{\"action\":\"decide\",\"ruleId\":\"$RULE_ID\",\"choice\":\"option B\",\"rationale\":\"two deposits vs zero\",\"reversalEvidence\":\"A gets more deposits\"}" \
  | expect "decision_log records a decision against an earlier rule" "r['result']['decision']['ruleId']=='$RULE_ID'"
call hive fetch_page '{"url":"http://en.wikipedia.org/wiki/Test"}' \
  | expect "fetch_page refuses plain http" 'r["result"]["error"]=="https_only"'
call hive fetch_page '{"url":"https://127.0.0.1/admin"}' \
  | expect "fetch_page refuses hosts outside the allowlist" 'r["result"]["error"]=="host_not_allowed"'
python3 - "$PWD" <<'PY' || { echo "FAIL: fetch allowlist and hive egressDomains differ"; exit 1; }
import re, sys
root = sys.argv[1]
hosts = lambda path, pat: set(re.findall(r'"([a-z0-9.-]+\.[a-z]+)"', re.search(pat, open(path).read(), re.S).group(1)))
lib = hosts(f"{root}/hive/bot/lib/fetch.ts", r"FETCH_ALLOWED_HOSTS = \[(.*?)\]")
egress = hosts(f"{root}/hive/bot/agent.ts", r"egressDomains: \[(.*?)\]")
assert lib and lib == egress, (lib, egress)
PY
echo "ok: fetch allowlist matches hive egressDomains"
call hive dispatch_task '{"agentId":"life-ops","task":"events","toolName":"list_events","input":{"limit":50}}' \
  | expect "hive -> life-ops direct tool" "'smoke event $RUN' in r['result']['dispatch']['reply']"
call hive dispatch_task '{"agentId":"nobody","task":"hello"}' \
  | expect "hive rejects unknown agent" 'r["result"]["error"]=="unknown_agent"'
call hive dispatch_status '{}' \
  | expect "hive dispatch_status history" 'len(r["result"]["dispatches"])>=2'
call hive swarm_briefing '{}' \
  | expect "hive swarm_briefing gathers both peers" "r['result']['today']=='$TODAY' and r['result']['study']['ok'] and r['result']['study']['data']['counts']['dueToday']>=1 and r['result']['calendar']['ok'] and any('$RUN' in e['title'] for e in r['result']['calendar']['data']['events'])"
TASK_ID=$(call student-coach list_tasks '{"status":"active"}' | python3 -c "import json,sys; r=json.load(sys.stdin); print(next(t['id'] for t in r['result']['tasks'] if '$RUN' in t['title']))")
call student-coach delete_task "{\"id\":\"$TASK_ID\"}" \
  | expect "student-coach delete_task" 'r["result"]["ok"]'
EVENT_ID=$(call life-ops list_events "{\"fromDate\":\"$TODAY\",\"toDate\":\"$TODAY\"}" | python3 -c "import json,sys; r=json.load(sys.stdin); print(next(e['id'] for e in r['result']['events'] if '$RUN' in e['title']))")
call life-ops delete_event "{\"id\":\"$EVENT_ID\"}" \
  | expect "life-ops delete_event" 'r["result"]["ok"]'
echo "swarm smoke passed"
