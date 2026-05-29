import { db } from "../db";

export interface WorkloadDay {
  date: string;
  user_name: string;
  user_id: string | null;
  hours: number;
}

export function getWorkload(from: string, to: string, projectId?: string): WorkloadDay[] {
  const baseFilter = projectId ? "AND t.project_id = ?" : "";
  const params: unknown[] = [from, to];
  if (projectId) params.push(projectId);

  // Por responsável, agrupa por semana (usa due_date como proxy de quando trabalhou)
  const rows = db.prepare(
    `SELECT
       strftime('%Y-%m-%d', t.due_date) as date,
       t.responsible_user_id as user_id,
       COALESCE(u.name, 'Sem responsável') as user_name,
       COALESCE(SUM(COALESCE(t.estimate_hours, 4)), 0) as hours
     FROM tasks t
     LEFT JOIN users u ON u.id = t.responsible_user_id
     WHERE t.due_date BETWEEN ? AND ? ${baseFilter}
       AND t.responsible_user_id IS NOT NULL
     GROUP BY strftime('%Y-%m-%d', t.due_date), t.responsible_user_id
     ORDER BY date`
  ).all(...params) as WorkloadDay[];

  return rows;
}

export interface KanbanAnalytics {
  total: number;
  active: number;
  overdue: number;
  completed: number;
  cancelled: number;
  by_status: Record<string, number>;
  by_user: Array<{ user_id: string | null; user_name: string; count: number }>;
  bottlenecks: Array<{ status: string; count: number; wip_limit: number | null }>;
}

export function getKanbanAnalytics(projectId?: string): KanbanAnalytics {
  const where = projectId ? "WHERE t.project_id = ?" : "";
  const params = projectId ? [projectId] : [];

  const totals = db.prepare(
    `SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status NOT IN ('concluida','cancelada') THEN 1 ELSE 0 END) as active,
      SUM(CASE WHEN due_date < date('now') AND status NOT IN ('concluida','cancelada') THEN 1 ELSE 0 END) as overdue,
      SUM(CASE WHEN status = 'concluida' THEN 1 ELSE 0 END) as completed,
      SUM(CASE WHEN status = 'cancelada' THEN 1 ELSE 0 END) as cancelled
     FROM tasks t ${where}`
  ).get(...params) as any;

  const by_status_rows = db.prepare(
    `SELECT status, COUNT(*) as cnt FROM tasks t ${where} GROUP BY status`
  ).all(...params) as { status: string; cnt: number }[];
  const by_status: Record<string, number> = {};
  for (const r of by_status_rows) by_status[r.status] = r.cnt;

  const by_user = db.prepare(
    `SELECT t.responsible_user_id as user_id,
            COALESCE(u.name, 'Sem responsável') as user_name,
            COUNT(*) as count
     FROM tasks t ${where.replace("WHERE", "WHERE t.status NOT IN ('concluida','cancelada') AND")}
     LEFT JOIN users u ON u.id = t.responsible_user_id
     GROUP BY t.responsible_user_id
     ORDER BY count DESC`
  ).all(...params) as { user_id: string | null; user_name: string; count: number }[];

  const bottlenecks = db.prepare(
    `SELECT kr.status, COUNT(t.id) as count, kr.wip_limit
     FROM kanban_rules kr
     LEFT JOIN tasks t ON t.status = kr.status ${projectId ? "AND t.project_id = ?" : ""}
     GROUP BY kr.status
     HAVING kr.wip_limit IS NOT NULL AND count >= kr.wip_limit`
  ).all(...(projectId ? [projectId] : [])) as { status: string; count: number; wip_limit: number | null }[];

  return {
    total: totals.total || 0,
    active: totals.active || 0,
    overdue: totals.overdue || 0,
    completed: totals.completed || 0,
    cancelled: totals.cancelled || 0,
    by_status,
    by_user,
    bottlenecks,
  };
}
