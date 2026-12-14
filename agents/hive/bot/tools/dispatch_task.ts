import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  BUILTIN_PEERS,
  normalizeId,
  SWARM_KEY,
  type SwarmAgent,
} from "../lib/swarm.js";

type DispatchRecord = {
  id: string;
  agentId: string;
  task: string;
  status: "queued";
  createdAt: string;
};

export default defineTool({
  description:
    "Queue a task for a swarm agent and return routing guidance for the hive.",
  inputSchema: z.object({
    agentId: z.string().min(2).max(64),
    task: z.string().min(3).max(2000),
  }),
  effect: "write",
  dryRunResult: ({ agentId, task }) => ({
    ok: true,
    dryRun: true,
    agentId: normalizeId(agentId),
    taskPreview: task.slice(0, 80),
  }),
  async execute({ agentId, task }, ctx) {
    const normalized = normalizeId(agentId);
    const registered = ((await ctx.host.kv.get(SWARM_KEY)) as SwarmAgent[] | null) ?? [];
    const agent =
      BUILTIN_PEERS.find((peer) => peer.id === normalized) ??
      registered.find((entry) => entry.id === normalized);

    if (!agent) {
      return { ok: false, error: "unknown_agent", agentId: normalized };
    }

    const record: DispatchRecord = {
      id: `disp_${Date.now().toString(36)}`,
      agentId: normalized,
      task,
      status: "queued",
      createdAt: new Date().toISOString(),
    };
    await ctx.host.kv.put(`swarm:dispatch:${record.id}`, record);

    const route =
      agent.kind === "peer"
        ? {
            method: "peer_ask" as const,
            peerConnectionHint: agent.peerSlug ?? agent.id,
            instruction: `Ask the peer MCP connection for ${agent.peerSlug ?? agent.id} with this task, then return its answer.`,
          }
        : {
            method: "external_hint" as const,
            endpointHint: agent.endpointHint ?? null,
            instruction:
              "External agent registered only in the directory. Tell the user a peer connection file is still required for live ask/call_tool.",
          };

    return { ok: true, dispatch: record, agent, route };
  },
});
