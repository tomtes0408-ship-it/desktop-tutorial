import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { isActive, localDate, sortTasks, TASKS_KEY, type StudyTask } from "../lib/tasks.js";

export default defineTool({
  description: "List incomplete tasks with due dates within the next N days.",
  inputSchema: z.object({
    withinDays: z.number().int().min(0).max(60).default(7),
  }),
  effect: "read",
  async execute({ withinDays }, ctx) {
    const tasks = ((await ctx.host.kv.get(TASKS_KEY)) as StudyTask[] | null) ?? [];
    const today = localDate();
    const limit = localDate(withinDays);

    // Dates are YYYY-MM-DD strings in Israel time, so string order is date order.
    const active = tasks.filter((task) => isActive(task) && task.dueDate !== undefined);
    const upcoming = active.filter((task) => task.dueDate! >= today && task.dueDate! <= limit);
    const overdue = active.filter((task) => task.dueDate! < today);

    return {
      today,
      withinDays,
      overdue: sortTasks(overdue),
      count: upcoming.length,
      tasks: sortTasks(upcoming),
    };
  },
});
