import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { REPORTS_KEY, type StoredReport } from "../lib/reports.js";

export default defineTool({
  description: "List recently saved study reports.",
  inputSchema: z.object({
    limit: z.number().int().min(1).max(20).default(5),
  }),
  effect: "read",
  async execute({ limit }, ctx) {
    const reports = ((await ctx.host.kv.get(REPORTS_KEY)) as StoredReport[] | null) ?? [];
    return { count: Math.min(limit, reports.length), reports: reports.slice(0, limit) };
  },
});
