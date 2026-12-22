import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { BUILTIN_PEERS, canonicalAgentId, SWARM_KEY, type SwarmAgent } from "../lib/swarm.js";

export default defineTool({
  description: "Remove a dynamically registered agent from the swarm directory.",
  inputSchema: z.object({ id: z.string().min(2).max(64) }),
  effect: "write",
  dryRunResult: ({ id }) => ({ ok: true, dryRun: true, id: canonicalAgentId(id) }),
  async execute({ id }, ctx) {
    const normalized = canonicalAgentId(id);
    if (BUILTIN_PEERS.some((peer) => canonicalAgentId(peer.id) === normalized)) {
      return { ok: false, error: "cannot_unregister_builtin", id: normalized };
    }
    const registered = ((await ctx.host.kv.get(SWARM_KEY)) as SwarmAgent[] | null) ?? [];
    const next = registered.filter((agent) => canonicalAgentId(agent.id) !== normalized);
    if (next.length === registered.length) {
      return { ok: false, error: "not_found", id: normalized };
    }
    await ctx.host.kv.put(SWARM_KEY, next);
    return { ok: true, id: normalized, count: next.length };
  },
});
