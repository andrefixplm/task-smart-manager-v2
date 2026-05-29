import { apiRequest } from "../client";
import type { WorkloadPoint } from "@shared/schemas";

interface KanbanStats {
  total: number;
  active: number;
  overdue: number;
  completed: number;
  cancelled: number;
  by_status: Record<string, number>;
  by_user: Array<{ user_id: string | null; user_name: string; count: number }>;
  bottlenecks: Array<{ status: string; count: number; wip_limit: number | null }>;
}

export const analyticsApi = {
  dashboard: () => apiRequest<KanbanStats>("/analytics/dashboard"),
  workload: (params: { from?: string; to?: string; project_id?: string }) =>
    apiRequest<WorkloadPoint[]>("/analytics/workload", { query: params as any }),
  kanban: () => apiRequest<KanbanStats>("/analytics/kanban"),
};
