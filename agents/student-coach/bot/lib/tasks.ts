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
