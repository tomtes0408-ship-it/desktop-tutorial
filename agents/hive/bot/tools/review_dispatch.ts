import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  BUILTIN_PEERS,
  canonicalAgentId,
  DISPATCH_PREFIX,
  SWARM_KEY,
  type DispatchRecord,
  type SwarmAgent,
} from "../lib/swarm.js";

/** Reviewers that are not peers: hive's own critic subagent and the human user. */
const NON_PEER_REVIEWERS = ["critic", "user"];

export default defineTool({
  description:
    "Record an independent review of a dispatched task's answer: PASS, REVISE or BLOCKED, with the checks that were run. " +
    "An answer stays 'self-reported' until this is recorded. The agent that produced the answer cannot review it. " +
    "Record reviewer 'critic' only with the verdict the critic subagent actually returned.",
  inputSchema: z.object({
    id: z.string().min(3),
    verdict: z.enum(["PASS", "REVISE", "BLOCKED"]),
    reviewer: z.string().min(2).max(64),
    checks: z.array(z.string().min(3).max(300)).min(1).max(20),
    note: z.string().max(2000).optional(),
  }),
  effect: "write",
  dryRunResult: ({ id, verdict }) => ({ ok: true, dryRun: true, id, verdict }),
  async execute({ id, verdict, reviewer, checks, note }, ctx) {
    const key = `${DISPATCH_PREFIX}${id}`;
    const record = (await ctx.host.kv.get(key)) as DispatchRecord | null;
    if (!record) return { ok: false, error: "not_found", id };
    if (record.status !== "completed") {
      return { ok: false, error: "not_completed", status: record.status };
    }
    const reviewerId = canonicalAgentId(reviewer);
    if (reviewerId === canonicalAgentId(record.agentId)) {
      return { ok: false, error: "self_review_not_allowed", agentId: record.agentId };
    }
    const registered = ((await ctx.host.kv.get(SWARM_KEY)) as SwarmAgent[] | null) ?? [];
    const known = new Set([
      ...NON_PEER_REVIEWERS,
      ...BUILTIN_PEERS.map((peer) => canonicalAgentId(peer.id)),
      ...registered.map((entry) => canonicalAgentId(entry.id)),
    ]);
    if (!known.has(reviewerId)) {
      return { ok: false, error: "unknown_reviewer", reviewer: reviewerId, known: [...known] };
    }
    if (record.verification && record.verification.state !== "self-reported") {
      record.reviewHistory = [...(record.reviewHistory ?? []), record.verification];
    }
    record.verification = {
      state: verdict === "PASS" ? "pass" : verdict === "REVISE" ? "revise" : "blocked",
      reviewer: reviewerId,
      checks,
      note,
      reviewedAt: new Date().toISOString(),
      sessionId: ctx.session.id,
    };
    record.updatedAt = record.verification.reviewedAt!;
    await ctx.host.kv.put(key, record);
    return { ok: true, dispatch: record };
  },
});
