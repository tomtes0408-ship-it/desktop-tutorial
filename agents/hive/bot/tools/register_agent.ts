import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  BUILTIN_PEERS,
  canonicalAgentId,
  NON_PEER_REVIEWERS,
  normalizeId,
  SWARM_KEY,
  type SwarmAgent,
} from "../lib/swarm.js";

export default defineTool({
  description:
    "Register an external or additional agent into the hive swarm directory.",
  inputSchema: z.object({
    id: z.string().min(2).max(64),
    description: z.string().min(3).max(280),
    peerSlug: z.string().min(2).max(64).optional(),
    endpointHint: z.string().max(400).optional(),
  }),
  effect: "write",
  dryRunResult: ({ id, description }) => ({
    ok: true,
    dryRun: true,
    agent: { id: canonicalAgentId(id), description },
  }),
  async execute({ id, description, peerSlug, endpointHint }, ctx) {
    const normalized = canonicalAgentId(id);
    if (normalized.length < 2) {
      return { ok: false, error: "invalid_id", id: normalized };
    }
    if (NON_PEER_REVIEWERS.includes(normalized)) {
      return { ok: false, error: "id_reserved", id: normalized };
    }
    if (BUILTIN_PEERS.some((peer) => canonicalAgentId(peer.id) === normalized)) {
      return { ok: false, error: "id_conflicts_with_builtin", id: normalized };
    }

    const registered = ((await ctx.host.kv.get(SWARM_KEY)) as SwarmAgent[] | null) ?? [];
    const next: SwarmAgent = {
      id: normalized,
      description,
      kind: peerSlug ? "peer" : "external",
      peerSlug: peerSlug ? normalizeId(peerSlug) : undefined,
      endpointHint,
      registeredAt: new Date().toISOString(),
    };
    const without = registered.filter((agent) => canonicalAgentId(agent.id) !== normalized);
    without.push(next);
    await ctx.host.kv.put(SWARM_KEY, without);
    return { ok: true, agent: next, count: without.length };
  },
});
