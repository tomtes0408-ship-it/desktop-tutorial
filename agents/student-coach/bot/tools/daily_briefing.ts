import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { isActive, localDate, sortTasks, TASKS_KEY, TIME_ZONE, type StudyTask } from "../lib/tasks.js";

export default defineTool({
  description: "Build a structured daily study briefing from stored tasks.",
  inputSchema: z.object({}),
  effect: "read",
  async execute(_input, ctx) {
    const tasks = ((await ctx.host.kv.get(TASKS_KEY)) as StudyTask[] | null) ?? [];
    const active = sortTasks(tasks.filter(isActive));
    const urgent = active.filter((task) => task.priority <= 2);
    const today = localDate();
    const dueToday = active.filter((task) => task.dueDate === today);
    const overdue = active.filter((task) => task.dueDate !== undefined && task.dueDate < today);

    return {
      generatedAt: new Date().toISOString(),
      today,
      timeZone: TIME_ZONE,
      counts: {
        active: active.length,
        urgent: urgent.length,
        dueToday: dueToday.length,
        overdue: overdue.length,
      },
      overdue,
      dueToday,
      urgent,
      nextUp: active.slice(0, 5),
    };
  },
});
