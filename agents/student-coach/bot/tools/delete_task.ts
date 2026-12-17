import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { TASKS_KEY, type StudyTask } from "../lib/tasks.js";

export default defineTool({
  description: "Permanently delete a study task by id. Prefer update_task(status=cancelled) when the student may want history.",
  inputSchema: z.object({
    id: z.string().min(3).describe("Task id returned by add_task or list_tasks"),
  }),
  effect: "write",
  dryRunResult: ({ id }) => ({ ok: true, dryRun: true, id }),
  async execute({ id }, ctx) {
    const tasks = ((await ctx.host.kv.get(TASKS_KEY)) as StudyTask[] | null) ?? [];
    const next = tasks.filter((task) => task.id !== id);
    if (next.length === tasks.length) {
      return { ok: false, error: "not_found", id };
    }
    await ctx.host.kv.put(TASKS_KEY, next);
    return { ok: true, id, remaining: next.length };
  },
});
