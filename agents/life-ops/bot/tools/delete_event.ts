import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { EVENTS_KEY, type CalendarEvent } from "../lib/life.js";

export default defineTool({
  description: "Delete a local calendar event by id.",
  inputSchema: z.object({
    id: z.string().min(3).describe("Event id returned by add_event or list_events"),
  }),
  effect: "write",
  dryRunResult: ({ id }) => ({ ok: true, dryRun: true, id }),
  async execute({ id }, ctx) {
    const events = ((await ctx.host.kv.get(EVENTS_KEY)) as CalendarEvent[] | null) ?? [];
    const next = events.filter((event) => event.id !== id);
    if (next.length === events.length) {
      return { ok: false, error: "not_found", id };
    }
    await ctx.host.kv.put(EVENTS_KEY, next);
    return { ok: true, id, remaining: next.length };
  },
});
