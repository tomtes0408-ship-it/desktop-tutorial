import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { sortTasks, TASKS_KEY, type StudyTask } from "../lib/tasks.js";

export default defineTool({
  description: "Build a structured daily study briefing from stored tasks.",
  inputSchema: z.object({}),
  effect: "read",
  async execute(_input, ctx) {
    const tasks = ((await ctx.host.kv.get(TASKS_KEY)) as StudyTask[] | null) ?? [];
    const active = sortTasks(
      tasks.filter((task) => task.status === "pending" || task.status === "in_progress"),
    );
    const urgent = active.filter((task) => task.priority <= 2);
    const today = new Date().toISOString().slice(0, 10);
    const dueToday = active.filter((task) => task.dueDate === today);

    return {
      generatedAt: new Date().toISOString(),
      timezoneNote: "Asia/Jerusalem (dates stored as YYYY-MM-DD)",
      counts: {
        active: active.length,
        urgent: urgent.length,
        dueToday: dueToday.length,
      },
      dueToday,
      urgent,
      nextUp: active.slice(0, 5),
    };
  },
});
