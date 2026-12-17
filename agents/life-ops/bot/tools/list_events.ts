import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { EVENTS_KEY, localDate, localTime, type CalendarEvent } from "../lib/life.js";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");

export default defineTool({
  description:
    "List local calendar events by Israel-time date. Without dates, lists events from today on; " +
    "set fromDate and toDate to the same day for a single day.",
  inputSchema: z.object({
    fromDate: day.optional(),
    toDate: day.optional(),
    limit: z.number().int().min(1).max(50).default(20),
  }),
  effect: "read",
  async execute({ fromDate, toDate, limit }, ctx) {
    const events = ((await ctx.host.kv.get(EVENTS_KEY)) as CalendarEvent[] | null) ?? [];
    const from = fromDate ?? localDate();
    const matching = events
      .map((event) => ({ ...event, localDate: localDate(event.startAt), localStart: localTime(event.startAt) }))
      .filter((event) => event.localDate >= from && (toDate === undefined || event.localDate <= toDate))
      .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
    return {
      fromDate: from,
      toDate: toDate ?? null,
      total: matching.length,
      events: matching.slice(0, limit),
    };
  },
});
