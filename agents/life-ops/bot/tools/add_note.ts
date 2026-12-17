import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { NOTES_KEY, newId, type LifeNote } from "../lib/life.js";

export default defineTool({
  description: "Add a local life note with optional tags.",
  inputSchema: z.object({
    title: z.string().min(2).max(200),
    body: z.string().min(1).max(4000),
    tags: z.array(z.string().min(1).max(40)).max(10).default([]),
  }),
  effect: "write",
  dryRunResult: ({ title }) => ({ ok: true, dryRun: true, title }),
  async execute({ title, body, tags }, ctx) {
    const now = new Date().toISOString();
    const note: LifeNote = {
      id: newId("note"),
      title,
      body,
      tags,
      createdAt: now,
      updatedAt: now,
    };
    const notes = ((await ctx.host.kv.get(NOTES_KEY)) as LifeNote[] | null) ?? [];
    notes.unshift(note);
    await ctx.host.kv.put(NOTES_KEY, notes.slice(0, 200));
    return { ok: true, note };
  },
});
