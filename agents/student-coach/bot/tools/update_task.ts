import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { TASKS_KEY, type Priority, type StudyTask, type TaskStatus } from "../lib/tasks.js";

export default defineTool({
  description: "Update an existing study task by id.",
  inputSchema: z.object({
    id: z.string().min(3),
    title: z.string().min(2).max(200).optional(),
    description: z.string().max(1000).optional(),
    category: z.string().min(2).max(40).optional(),
    priority: z.number().int().min(1).max(5).optional(),
    status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional(),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "dueDate must be YYYY-MM-DD").optional(),
    courseName: z.string().max(120).optional(),
  }),
  effect: "write",
  dryRunResult: ({ id }) => ({ ok: true, dryRun: true, id }),
  async execute(input, ctx) {
    const tasks = ((await ctx.host.kv.get(TASKS_KEY)) as StudyTask[] | null) ?? [];
    const index = tasks.findIndex((task) => task.id === input.id);
    if (index < 0) {
      return { ok: false, error: "not_found", id: input.id };
    }
    const current = tasks[index];
    const now = new Date().toISOString();
    const nextStatus = (input.status as TaskStatus | undefined) ?? current.status;
    let completedAt = current.completedAt;
    if (nextStatus === "completed") {
      completedAt = now;
    } else if (input.status !== undefined) {
      completedAt = undefined;
    }
    const next: StudyTask = {
      ...current,
      title: input.title ?? current.title,
      description: input.description ?? current.description,
      category: input.category ?? current.category,
      priority: (input.priority as Priority | undefined) ?? current.priority,
      status: nextStatus,
      dueDate: input.dueDate ?? current.dueDate,
      courseName: input.courseName ?? current.courseName,
      updatedAt: now,
      completedAt,
    };
    tasks[index] = next;
    await ctx.host.kv.put(TASKS_KEY, tasks);
    return { ok: true, task: next };
  },
});
