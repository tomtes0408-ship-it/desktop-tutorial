import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { NOTES_KEY, type LifeNote } from "../lib/life.js";

export default defineTool({
  description: "List local life notes, optionally filtered by tag.",
  inputSchema: z.object({
    tag: z.string().optional(),
    limit: z.number().int().min(1).max(50).default(20),
  }),
  effect: "read",
  async execute({ tag, limit }, ctx) {
    const notes = ((await ctx.host.kv.get(NOTES_KEY)) as LifeNote[] | null) ?? [];
    const filtered = tag ? notes.filter((note) => note.tags.includes(tag)) : notes;
    const sorted = [...filtered].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { count: Math.min(limit, sorted.length), notes: sorted.slice(0, limit) };
  },
});
