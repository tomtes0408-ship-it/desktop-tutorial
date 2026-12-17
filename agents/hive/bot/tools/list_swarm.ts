import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { BUILTIN_PEERS, SWARM_KEY, type SwarmAgent } from "../lib/swarm.js";

export default defineTool({
  description: "List built-in peers and dynamically registered swarm agents.",
  inputSchema: z.object({}),
  effect: "read",
  async execute(_input, ctx) {
    const registered = ((await ctx.host.kv.get(SWARM_KEY)) as SwarmAgent[] | null) ?? [];
    return {
      builtin: BUILTIN_PEERS,
      registered,
      total: BUILTIN_PEERS.length + registered.length,
    };
  },
});
