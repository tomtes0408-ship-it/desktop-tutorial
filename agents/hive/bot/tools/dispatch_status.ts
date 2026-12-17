import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  BUILTIN_PEERS,
  connectionName,
  DISPATCH_INDEX_KEY,
  DISPATCH_PREFIX,
  parsePeerReply,
  SWARM_KEY,
  toDispatchStatus,
  type DispatchRecord,
  type SwarmAgent,
} from "../lib/swarm.js";

export default defineTool({
  description:
    "Show dispatched swarm tasks. With an id, follow up a running task by checking its peer session.",
  inputSchema: z.object({
    id: z.string().min(3).optional(),
    waitSeconds: z.number().int().min(0).max(30).default(10),
    limit: z.number().int().min(1).max(50).default(10),
  }),
  effect: "write",
  dryRunResult: ({ id }) => ({ ok: true, dryRun: true, id: id ?? null }),
  async execute({ id, waitSeconds, limit }, ctx) {
    if (!id) {
      const index = ((await ctx.host.kv.get(DISPATCH_INDEX_KEY)) as string[] | null) ?? [];
      const records = await Promise.all(
        index
          .slice(0, limit)
          .map(async (key) => (await ctx.host.kv.get(`${DISPATCH_PREFIX}${key}`)) as DispatchRecord | null),
      );
      return { ok: true, dispatches: records.filter((r): r is DispatchRecord => r !== null) };
    }

    const key = `${DISPATCH_PREFIX}${id}`;
    const record = (await ctx.host.kv.get(key)) as DispatchRecord | null;
    if (!record) {
      return { ok: false, error: "not_found", id };
    }
    if (record.status !== "running" || !record.sessionId) {
      return { ok: true, dispatch: record };
    }

    const registered = ((await ctx.host.kv.get(SWARM_KEY)) as SwarmAgent[] | null) ?? [];
    const agent =
      BUILTIN_PEERS.find((peer) => peer.id === record.agentId) ??
      registered.find((entry) => entry.id === record.agentId);
    const connection = connectionName(agent?.peerSlug ?? record.agentId);
    try {
      const result = await ctx.host.mcp.callTool(connection, "check", {
        sessionId: record.sessionId,
        waitSeconds,
      });
      const peer = parsePeerReply(result);
      record.status = toDispatchStatus(peer.status);
      record.reply = peer.reply ?? record.reply;
      record.error = peer.error;
    } catch (error) {
      record.error = error instanceof Error ? error.message : String(error);
    }
    record.updatedAt = new Date().toISOString();
    if (record.status === "completed" && !record.verification) {
      record.verification = { state: "self-reported" };
    }
    await ctx.host.kv.put(key, record);
    return { ok: record.status !== "failed", dispatch: record };
  },
});
