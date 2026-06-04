import { db } from "../db";
import { AppError } from "../middleware/errorHandler";
import { newId } from "../utils/ids";
import { nowIso } from "../utils/dates";
import type {
  Project,
  CreateProjectInput,
  UpdateProjectInput,
  ProjectDashboard,
  Sprint,
} from "../../shared/schemas";

type ProjectRow = Project;

function calculateHealthFromTasks(totals: { tasks: number; completed: number; in_progress: number; overdue: number }): number {
  if (totals.tasks === 0) return 100;
  const health = 100 - (totals.overdue * 10) + (totals.completed * 5) - (totals.in_progress * 3);
  return Math.max(0, Math.min(100, Math.round(health)));
}

function row2project(r: Record<string, unknown>): Project {
  return r as unknown as Project;
}

export function listProjects(): Project[] {
  return (db.prepare("SELECT * FROM projects ORDER BY created_at DESC").all() as Record<string, unknown>[])
    .map(row2project);
}

export function getProject(id: string): Project {
  const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!row) throw new AppError(404, "PROJECT_NOT_FOUND", "Projeto não encontrado");
  return row2project(row);
}

export function createProject(input: CreateProjectInput): Project {
  const existing = db.prepare("SELECT id FROM projects WHERE upper(code) = upper(?)").get(input.code);
  if (existing) throw new AppError(409, "CODE_TAKEN", "Código de projeto já existe");
  const id = newId("prj");
  const now = nowIso();
  db.prepare(
    `INSERT INTO projects
      (id, code, name, description, status, health_percent, due_date, budget_planned, budget_actual,
       scope_done_percent, quality_score, owner_user_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.code.toUpperCase(),
    input.name.trim(),
    input.description ?? null,
    input.status ?? "ativo",
    input.health_percent ?? 100,
    input.due_date ?? null,
    input.budget_planned ?? null,
    input.budget_actual ?? null,
    input.scope_done_percent ?? 0,
    input.quality_score ?? 100,
    input.owner_user_id ?? null,
    now, now
  );
  return getProject(id);
}

export function updateProject(id: string, input: UpdateProjectInput): Project {
  getProject(id);
  const now = nowIso();
  const sets: string[] = ["updated_at = ?"];
  const vals: unknown[] = [now];
  const map: Record<string, string> = {
    code: "code", name: "name", description: "description", status: "status",
    health_percent: "health_percent", due_date: "due_date",
    budget_planned: "budget_planned", budget_actual: "budget_actual",
    scope_done_percent: "scope_done_percent", quality_score: "quality_score",
    owner_user_id: "owner_user_id",
  };
  for (const [key, col] of Object.entries(map)) {
    const v = (input as Record<string, unknown>)[key];
    if (v !== undefined) { sets.push(`${col} = ?`); vals.push(v ?? null); }
  }
  vals.push(id);
  db.prepare(`UPDATE projects SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
  return getProject(id);
}

export function deleteProject(id: string): void {
  getProject(id);
  db.prepare("DELETE FROM projects WHERE id = ?").run(id);
}

export function getProjectDashboard(id: string): ProjectDashboard {
  const project = getProject(id);

  const totals = db.prepare(
    `SELECT
      COUNT(*) as tasks,
      SUM(CASE WHEN status = 'concluida' THEN 1 ELSE 0 END) as completed,
      SUM(CASE WHEN status IN ('levantamento','em_desenvolvimento') THEN 1 ELSE 0 END) as in_progress,
      SUM(CASE WHEN due_date < date('now') AND status NOT IN ('concluida','cancelada') THEN 1 ELSE 0 END) as overdue,
      SUM(CASE WHEN status = 'cancelada' THEN 1 ELSE 0 END) as cancelled
     FROM tasks WHERE project_id = ?`
  ).get(id) as { tasks: number; completed: number; in_progress: number; overdue: number; cancelled: number };

  const byStatusRows = db.prepare(
    "SELECT status, COUNT(*) as cnt FROM tasks WHERE project_id = ? GROUP BY status"
  ).all(id) as { status: string; cnt: number }[];
  const by_status: Record<string, number> = {};
  for (const r of byStatusRows) by_status[r.status] = r.cnt;

  const byAssignee = db.prepare(
    `SELECT t.responsible_user_id as user_id,
            COALESCE(u.name, 'Sem responsável') as user_name,
            COUNT(*) as count
     FROM tasks t
     LEFT JOIN users u ON u.id = t.responsible_user_id
     WHERE t.project_id = ?
     GROUP BY t.responsible_user_id`
  ).all(id) as { user_id: string | null; user_name: string; count: number }[];

  const activeSprint = db.prepare(
    `SELECT * FROM sprints
     WHERE project_id = ? AND start_date <= date('now') AND end_date >= date('now')
     ORDER BY start_date DESC LIMIT 1`
  ).get(id) as Sprint | undefined;

  return {
    project: { ...project, health_percent: calculateHealthFromTasks(totals) },
    totals: {
      tasks: totals.tasks || 0,
      completed: totals.completed || 0,
      in_progress: totals.in_progress || 0,
      overdue: totals.overdue || 0,
      cancelled: totals.cancelled || 0,
    },
    by_status,
    by_assignee: byAssignee.map((r) => ({ ...r, count: r.count })),
    active_sprint: activeSprint ?? null,
  };
}
