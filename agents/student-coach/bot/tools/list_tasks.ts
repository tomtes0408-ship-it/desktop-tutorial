import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { sortTasks, TASKS_KEY, type StudyTask } from "../lib/tasks.js";

export default defineTool({
  description: "List study tasks, optionally filtered by status.",
  inputSchema: z.object({
    status: z
      .enum(["pending", "in_progress", "completed", "cancelled", "active"])
      .optional(),
  }),
  effect: "read",
  async execute({ status }, ctx) {
    const tasks = ((await ctx.host.kv.get(TASKS_KEY)) as StudyTask[] | null) ?? [];
    const filtered =
      status === undefined
        ? tasks
        : status === "active"
          ? tasks.filter((task) => task.status === "pending" || task.status === "in_progress")
          : tasks.filter((task) => task.status === status);
    return { count: filtered.length, tasks: sortTasks(filtered) };
  },
});
