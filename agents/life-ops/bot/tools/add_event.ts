import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { EVENTS_KEY, newId, type CalendarEvent } from "../lib/life.js";

export default defineTool({
  description: "Add a local calendar event (ISO-8601 startAt).",
  inputSchema: z.object({
    title: z.string().min(2).max(200),
    startAt: z.string().min(10),
    endAt: z.string().optional(),
    location: z.string().max(200).optional(),
    notes: z.string().max(1000).optional(),
  }),
  effect: "write",
  dryRunResult: ({ title, startAt }) => ({ ok: true, dryRun: true, title, startAt }),
  async execute(input, ctx) {
    const event: CalendarEvent = {
      id: newId("evt"),
      title: input.title,
      startAt: input.startAt,
      endAt: input.endAt,
      location: input.location,
      notes: input.notes,
      createdAt: new Date().toISOString(),
    };
    const events = ((await ctx.host.kv.get(EVENTS_KEY)) as CalendarEvent[] | null) ?? [];
    events.push(event);
    await ctx.host.kv.put(EVENTS_KEY, events);
    return { ok: true, event };
  },
});
