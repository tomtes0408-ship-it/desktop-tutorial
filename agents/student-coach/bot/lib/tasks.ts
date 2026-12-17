export type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
export type Priority = 1 | 2 | 3 | 4 | 5;

export type StudyTask = {
  id: string;
  title: string;
  description?: string;
  category: string;
  priority: Priority;
  status: TaskStatus;
  dueDate?: string;
  courseName?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
};

export const TASKS_KEY = "student:tasks";

export function newTaskId(): string {
  return `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function sortTasks(tasks: StudyTask[]): StudyTask[] {
  return [...tasks].sort((a, b) => {
    if (a.status === "completed" && b.status !== "completed") return 1;
    if (b.status === "completed" && a.status !== "completed") return -1;
    if (a.priority !== b.priority) return a.priority - b.priority;
    return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
  });
}

export const TIME_ZONE = "Asia/Jerusalem";

/** Calendar date (YYYY-MM-DD) in Israel, optionally shifted by whole days. */
export function localDate(offsetDays = 0, now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(shifted);
}

export function isActive(task: StudyTask): boolean {
  return task.status === "pending" || task.status === "in_progress";
}
