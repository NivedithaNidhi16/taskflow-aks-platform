
export type Priority = "Low" | "Medium" | "High";

export type TaskStatus =
  | "To Do"
  | "In Progress"
  | "Completed";

export interface Task {
  id: number;
  title: string;
  description: string | null;
  priority: Priority;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskInput {
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  due_date: string | null;
}
