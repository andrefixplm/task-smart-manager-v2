import { apiRequest } from "../client";
import type { Task, TaskDetail, CreateTaskInput, UpdateTaskInput, MoveTaskInput, Comment, CreateCommentInput, KanbanColumn, UpdateKanbanColumnInput, ImportResult, BatchUpdateTasksInput } from "@shared/schemas";

export const tasksApi = {
  list: (params?: Record<string, string | boolean | undefined>) =>
    apiRequest<Task[]>("/tasks", { query: params as any }),
  get: (id: string) => apiRequest<TaskDetail>(`/tasks/${id}`),
  create: (input: CreateTaskInput) => apiRequest<Task>("/tasks", { method: "POST", body: input }),
  update: (id: string, input: UpdateTaskInput) => apiRequest<Task>(`/tasks/${id}`, { method: "PATCH", body: input }),
  delete: (id: string) => apiRequest<void>(`/tasks/${id}`, { method: "DELETE" }),
  batchUpdate: (taskIds: string[], updates: Partial<UpdateTaskInput>) =>
    apiRequest<{ updated: number; failed: number; errors: Array<{ id: string; reason: string }> }>(`/tasks/batch/update`, { method: "PATCH", body: { task_ids: taskIds, updates } }),
  comments: (taskId: string) => apiRequest<Comment[]>(`/tasks/${taskId}/comments`),
  addComment: (taskId: string, input: CreateCommentInput) =>
    apiRequest<Comment>(`/tasks/${taskId}/comments`, { method: "POST", body: input }),
  move: (input: MoveTaskInput) => apiRequest<Task>("/kanban/move", { method: "POST", body: input }),
  columns: () => apiRequest<KanbanColumn[]>("/kanban/columns"),
  updateColumn: (status: string, input: UpdateKanbanColumnInput) =>
    apiRequest<KanbanColumn>(`/kanban/columns/${status}`, { method: "PATCH", body: input }),
  importCsv: (projectId: string, file: File) => {
    const form = new FormData();
    form.append("project_id", projectId);
    form.append("file", file);
    return apiRequest<ImportResult>("/import/csv", { method: "POST", body: form as any, isFormData: true });
  },
};
