import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { EVENTS_KEY, type CalendarEvent } from "../lib/life.js";

export default defineTool({
  description: "List local calendar events, optionally from a start date.",
  inputSchema: z.object({
    fromDate: z.string().optional(),
    limit: z.number().int().min(1).max(50).default(20),
  }),
  effect: "read",
  async execute({ fromDate, limit }, ctx) {
    const events = ((await ctx.host.kv.get(EVENTS_KEY)) as CalendarEvent[] | null) ?? [];
    const filtered = fromDate
      ? events.filter((event) => event.startAt.slice(0, 10) >= fromDate)
      : events;
    const sorted = [...filtered].sort((a, b) => a.startAt.localeCompare(b.startAt));
    return { count: Math.min(limit, sorted.length), events: sorted.slice(0, limit) };
  },
});
