import type { ToolResultValue } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { connectionName, parsePeerReply } from "../lib/swarm.js";

type PeerSection = { ok: true; data: ToolResultValue } | { ok: false; error: string };

function israelDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default defineTool({
  description:
    "One-call daily overview across the swarm: study tasks from student-coach and today's events " +
    "from life-ops, gathered by running their tools directly (no model turn). A peer that fails is " +
    "reported in its own section; the rest still returns.",
  inputSchema: z.object({}),
  effect: "read",
  async execute(_input, ctx) {
    const today = israelDate();

    async function peerTool(slug: string, toolName: string, input: Record<string, unknown>): Promise<PeerSection> {
      try {
        const result = await ctx.host.mcp.callTool(connectionName(slug), "call_tool", { toolName, input });
        const peer = parsePeerReply(result);
        if (peer.status === "failed" || peer.reply === undefined) {
          return { ok: false, error: peer.error ?? "peer returned no result" };
        }
        return { ok: true, data: JSON.parse(peer.reply) as ToolResultValue };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    }

    const [study, calendar] = await Promise.all([
      peerTool("student-coach", "daily_briefing", {}),
      peerTool("life-ops", "list_events", { fromDate: today, toDate: today }),
    ]);

    return { today, timeZone: "Asia/Jerusalem", study, calendar };
  },
});
