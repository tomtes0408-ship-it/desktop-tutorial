import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { NOTES_KEY, type LifeNote } from "../lib/life.js";

export default defineTool({
  description: "Delete a local life note by id.",
  inputSchema: z.object({
    id: z.string().min(3).describe("Note id returned by add_note or list_notes"),
  }),
  effect: "write",
  dryRunResult: ({ id }) => ({ ok: true, dryRun: true, id }),
  async execute({ id }, ctx) {
    const notes = ((await ctx.host.kv.get(NOTES_KEY)) as LifeNote[] | null) ?? [];
    const next = notes.filter((note) => note.id !== id);
    if (next.length === notes.length) {
      return { ok: false, error: "not_found", id };
    }
    await ctx.host.kv.put(NOTES_KEY, next);
    return { ok: true, id, remaining: next.length };
  },
});
