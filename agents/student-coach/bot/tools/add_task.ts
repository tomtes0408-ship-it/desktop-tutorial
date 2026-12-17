import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { newTaskId, TASKS_KEY, type Priority, type StudyTask } from "../lib/tasks.js";

export default defineTool({
  description: "Create a study task with optional due date, course, and priority.",
  inputSchema: z.object({
    title: z.string().min(2).max(200),
    description: z.string().max(1000).optional(),
    category: z.string().min(2).max(40).default("study"),
    priority: z.number().int().min(1).max(5).default(3),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "dueDate must be YYYY-MM-DD").optional(),
    courseName: z.string().max(120).optional(),
  }),
  effect: "write",
  dryRunResult: ({ title }) => ({ ok: true, dryRun: true, title }),
  async execute(input, ctx) {
    const now = new Date().toISOString();
    const task: StudyTask = {
      id: newTaskId(),
      title: input.title,
      description: input.description,
      category: input.category,
      priority: input.priority as Priority,
      status: "pending",
      dueDate: input.dueDate,
      courseName: input.courseName,
      createdAt: now,
      updatedAt: now,
    };
    const tasks = ((await ctx.host.kv.get(TASKS_KEY)) as StudyTask[] | null) ?? [];
    tasks.push(task);
    await ctx.host.kv.put(TASKS_KEY, tasks);
    return { ok: true, task };
  },
});
