import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { newReportId, REPORTS_KEY, type StoredReport } from "../lib/reports.js";

export default defineTool({
  description: "Persist a finished morning/evening/manual study report.",
  inputSchema: z.object({
    kind: z.enum(["morning", "evening", "manual"]),
    body: z.string().min(20).max(8000),
  }),
  effect: "write",
  dryRunResult: ({ kind }) => ({ ok: true, dryRun: true, kind }),
  async execute({ kind, body }, ctx) {
    const report: StoredReport = {
      id: newReportId(kind),
      kind,
      body,
      createdAt: new Date().toISOString(),
    };
    const reports = ((await ctx.host.kv.get(REPORTS_KEY)) as StoredReport[] | null) ?? [];
    reports.unshift(report);
    await ctx.host.kv.put(REPORTS_KEY, reports.slice(0, 50));
    return { ok: true, report };
  },
});
