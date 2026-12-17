import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  BUILTIN_PEERS,
  connectionName,
  DISPATCH_INDEX_KEY,
  DISPATCH_INDEX_LIMIT,
  DISPATCH_PREFIX,
  normalizeId,
  parsePeerReply,
  SWARM_KEY,
  toDispatchStatus,
  type DispatchRecord,
  type SwarmAgent,
} from "../lib/swarm.js";

export default defineTool({
  description:
    "Send a task to a swarm agent and return its answer. Peers are asked live; " +
    "if the peer is still working, the result is 'running' and dispatch_status follows it up. " +
    "Give toolName (and input) to run one of the peer's own tools directly, with no model turn.",
  inputSchema: z.object({
    agentId: z.string().min(2).max(64),
    task: z.string().min(3).max(2000),
    toolName: z.string().min(2).max(64).optional(),
    input: z.record(z.string(), z.unknown()).optional(),
  }),
  effect: "write",
  dryRunResult: ({ agentId, task }) => ({
    ok: true,
    dryRun: true,
    agentId: normalizeId(agentId),
    taskPreview: task.slice(0, 80),
  }),
  async execute({ agentId, task, toolName, input }, ctx) {
    const normalized = normalizeId(agentId);
    const registered = ((await ctx.host.kv.get(SWARM_KEY)) as SwarmAgent[] | null) ?? [];
    const agent =
      BUILTIN_PEERS.find((peer) => peer.id === normalized) ??
      registered.find((entry) => entry.id === normalized);

    if (!agent) {
      return { ok: false, error: "unknown_agent", agentId: normalized };
    }

    const now = new Date().toISOString();
    const record: DispatchRecord = {
      id: `disp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      agentId: normalized,
      task,
      toolName,
      status: "queued",
      createdAt: now,
      updatedAt: now,
    };

    if (agent.kind === "peer") {
      const connection = connectionName(agent.peerSlug ?? agent.id);
      try {
        const result = toolName
          ? await ctx.host.mcp.callTool(connection, "call_tool", { toolName, input: input ?? {} })
          : await ctx.host.mcp.callTool(connection, "ask", { message: task });
        const peer = parsePeerReply(result);
        record.status = toDispatchStatus(peer.status);
        record.sessionId = peer.sessionId;
        record.reply = peer.reply;
        record.error = peer.error;
      } catch (error) {
        record.status = "failed";
        record.error =
          `peer connection '${connection}' unreachable: ` +
          (error instanceof Error ? error.message : String(error));
      }
    } else {
      record.error =
        "external agent is only in the directory; add a peer connection file to reach it live";
    }
    record.updatedAt = new Date().toISOString();
    if (record.status === "completed") record.verification = { state: "self-reported" };

    await ctx.host.kv.put(`${DISPATCH_PREFIX}${record.id}`, record);
    const index = ((await ctx.host.kv.get(DISPATCH_INDEX_KEY)) as string[] | null) ?? [];
    await ctx.host.kv.put(
      DISPATCH_INDEX_KEY,
      [record.id, ...index].slice(0, DISPATCH_INDEX_LIMIT),
    );

    return { ok: record.status !== "failed", dispatch: record };
  },
});
