import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { sortTasks, TASKS_KEY, type StudyTask } from "../lib/tasks.js";

export default defineTool({
  description: "List incomplete tasks with due dates within the next N days.",
  inputSchema: z.object({
    withinDays: z.number().int().min(0).max(60).default(7),
  }),
  effect: "read",
  async execute({ withinDays }, ctx) {
    const tasks = ((await ctx.host.kv.get(TASKS_KEY)) as StudyTask[] | null) ?? [];
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const limit = new Date(today);
    limit.setUTCDate(limit.getUTCDate() + withinDays);

    const upcoming = tasks.filter((task) => {
      if (task.status === "completed" || task.status === "cancelled") return false;
      if (!task.dueDate) return false;
      const due = new Date(`${task.dueDate}T00:00:00.000Z`);
      return due >= today && due <= limit;
    });

    return {
      withinDays,
      count: upcoming.length,
      tasks: sortTasks(upcoming),
    };
  },
});
