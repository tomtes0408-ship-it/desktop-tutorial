import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { EVENTS_KEY, isDateTime, newId, type CalendarEvent } from "../lib/life.js";

export default defineTool({
  description:
    "Add a local calendar event. startAt/endAt are ISO-8601 date-times, preferably with an offset (e.g. 2026-12-17T10:00:00+02:00).",
  inputSchema: z.object({
    title: z.string().min(2).max(200),
    startAt: z.string().refine(isDateTime, "startAt must be an ISO-8601 date-time"),
    endAt: z.string().refine(isDateTime, "endAt must be an ISO-8601 date-time").optional(),
    location: z.string().max(200).optional(),
    notes: z.string().max(1000).optional(),
  }),
  effect: "write",
  dryRunResult: ({ title, startAt }) => ({ ok: true, dryRun: true, title, startAt }),
  async execute(input, ctx) {
    if (input.endAt && Date.parse(input.endAt) < Date.parse(input.startAt)) {
      return { ok: false, error: "endAt_before_startAt" };
    }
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
