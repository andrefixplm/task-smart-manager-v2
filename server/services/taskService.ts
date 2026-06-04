import { db } from "../db";
import { AppError } from "../middleware/errorHandler";
import { newId, newTaskCode, parseTaskCodeSequence } from "../utils/ids";
import { nowIso, isOverdue, daysBetween } from "../utils/dates";
import type {
  Task,
  TaskDetail,
  CreateTaskInput,
  UpdateTaskInput,
  Comment,
  TaskHistory,
  Attachment,
  TaskStatus,
} from "../../shared/schemas";

interface RawTask {
  id: string; code: string; project_id: string; sprint_id: string | null;
  title: string; description: string | null; status: string;
  responsible_user_id: string | null; due_date: string | null; priority: string;
  estimate_hours: number | null; progress_percent: number; external_ref: string | null;
  created_at: string; updated_at: string; status_changed_at: string;
}

function enrichTask(t: RawTask): Task {
  const aging = Math.floor(daysBetween(t.status_changed_at, new Date().toISOString()));
  const overdue = isOverdue(t.due_date, t.status);
  const pHigh = t.priority === "alto" || t.priority === "critico";

  let riskLevel: Task["risk_level"] = "baixo";
  if ((overdue && pHigh) || aging > 30) riskLevel = "critico";
  else if (overdue || (pHigh && aging > 15)) riskLevel = "alto";
  else if (pHigh || aging > 10) riskLevel = "medio";

  let nextAction = "Nenhuma ação pendente";
  if (t.status === "nao_iniciada") nextAction = "Iniciar levantamento de requisitos";
  if (t.status === "levantamento") nextAction = "Documentar e mover para desenvolvimento";
  if (t.status === "em_desenvolvimento") nextAction = overdue ? "Revisar prazo urgente" : "Continuar implementação";

  const responsible_name = (() => {
    if (!t.responsible_user_id) return null;
    const u = db.prepare("SELECT name FROM users WHERE id = ?").get(t.responsible_user_id) as { name: string } | undefined;
    return u?.name ?? null;
  })();

  const tags = (db.prepare(
    `SELECT tg.id, tg.name, tg.color FROM task_tags tt
     JOIN tags tg ON tg.id = tt.tag_id WHERE tt.task_id = ?`
  ).all(t.id) as { id: string; name: string; color: string }[]);

  const comments_count = (db.prepare("SELECT COUNT(*) as c FROM comments WHERE task_id = ?").get(t.id) as { c: number }).c;

  const project_code = (() => {
    const p = db.prepare("SELECT code FROM projects WHERE id = ?").get(t.project_id) as { code: string } | undefined;
    return p?.code ?? "";
  })();

  return {
    ...t,
    status: t.status as TaskStatus,
    priority: t.priority as Task["priority"],
    aging_days: aging,
    risk_level: riskLevel,
    next_action: nextAction,
    responsible_name,
    comments_count,
    project_code,
    tags,
  };
}

export interface TaskFilter {
  project_id?: string;
  sprint_id?: string;
  status?: string;
  assignee?: string;
  search?: string;
  overdue?: boolean;
  tag?: string;
}

export function listTasks(filter: TaskFilter = {}): Task[] {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filter.project_id) { conditions.push("t.project_id = ?"); params.push(filter.project_id); }
  if (filter.sprint_id) { conditions.push("t.sprint_id = ?"); params.push(filter.sprint_id); }
  if (filter.status) { conditions.push("t.status = ?"); params.push(filter.status); }
  if (filter.assignee) { conditions.push("t.responsible_user_id = ?"); params.push(filter.assignee); }
  if (filter.overdue) { conditions.push("t.due_date < date('now') AND t.status NOT IN ('concluida','cancelada')"); }
  if (filter.search) {
    conditions.push("(lower(t.title) LIKE ? OR lower(t.description) LIKE ? OR lower(t.code) LIKE ?)");
    const q = `%${filter.search.toLowerCase()}%`;
    params.push(q, q, q);
  }
  if (filter.tag) {
    conditions.push("EXISTS (SELECT 1 FROM task_tags tt JOIN tags tg ON tg.id = tt.tag_id WHERE tt.task_id = t.id AND lower(tg.name) = lower(?))");
    params.push(filter.tag);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = db.prepare(
    `SELECT t.* FROM tasks t ${where} ORDER BY t.created_at DESC`
  ).all(...params) as RawTask[];

  return rows.map(enrichTask);
}

export function getTask(id: string): Task {
  const row = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as RawTask | undefined;
  if (!row) throw new AppError(404, "TASK_NOT_FOUND", "Tarefa não encontrada");
  return enrichTask(row);
}

export function getTaskDetail(id: string): TaskDetail {
  const task = getTask(id);
  const comments = db.prepare(
    `SELECT c.*, u.name as author_name FROM comments c
     LEFT JOIN users u ON u.id = c.author_user_id
     WHERE c.task_id = ? ORDER BY c.created_at ASC`
  ).all(id) as Comment[];
  const history = db.prepare(
    `SELECT h.*, u.name as changed_by_name FROM task_history h
     LEFT JOIN users u ON u.id = h.changed_by
     WHERE h.task_id = ? ORDER BY h.created_at DESC`
  ).all(id) as TaskHistory[];
  const attachments = db.prepare(
    `SELECT a.*, u.name as uploaded_by_name FROM attachments a
     LEFT JOIN users u ON u.id = a.uploaded_by
     WHERE a.task_id = ? ORDER BY a.created_at DESC`
  ).all(id) as Attachment[];
  return { task, comments, history, attachments };
}

function nextTaskCode(projectId: string, projectCode: string): string {
  const rows = db.prepare(
    `SELECT code FROM tasks WHERE project_id = ?`
  ).all(projectId) as { code: string }[];

  let maxSeq = 0;
  for (const row of rows) {
    const seq = parseTaskCodeSequence(row.code);
    if (seq > maxSeq) maxSeq = seq;
  }

  return newTaskCode(projectCode, maxSeq + 1);
}

export function createTask(input: CreateTaskInput, actorId?: string): Task {
  const project = db.prepare("SELECT id, code FROM projects WHERE id = ?").get(input.project_id) as { id: string; code: string } | undefined;
  if (!project) throw new AppError(404, "PROJECT_NOT_FOUND", "Projeto não encontrado");

  const id = newId("tsk");
  const code = nextTaskCode(project.id, project.code);
  const now = nowIso();

  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO tasks
        (id, code, project_id, sprint_id, title, description, status, responsible_user_id, due_date, priority,
         estimate_hours, progress_percent, external_ref, created_at, updated_at, status_changed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id, code, project.id,
      input.sprint_id ?? null,
      input.title, input.description ?? null,
      input.status ?? "nao_iniciada",
      input.responsible_user_id ?? null,
      input.due_date ?? null,
      input.priority ?? "medio",
      input.estimate_hours ?? null,
      input.progress_percent ?? 0,
      input.external_ref ?? null,
      now, now, now
    );

    if (input.tag_ids?.length) {
      for (const tagId of input.tag_ids) {
        db.prepare("INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)").run(id, tagId);
      }
    }

    for (const body of input.initial_comments ?? []) {
      db.prepare(
        "INSERT INTO comments (id, task_id, author_user_id, body, kind, created_at) VALUES (?, ?, ?, ?, 'sistema', ?)"
      ).run(newId("cmt"), id, actorId ?? null, body, now);
    }
  });
  tx();

  return getTask(id);
}

export function updateTask(id: string, input: UpdateTaskInput, actorId?: string): Task {
  const old = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as RawTask | undefined;
  if (!old) throw new AppError(404, "TASK_NOT_FOUND", "Tarefa não encontrada");

  const now = nowIso();
  const sets: string[] = ["updated_at = ?"];
  const vals: unknown[] = [now];

  const trackableFields: Array<keyof UpdateTaskInput> = [
    "title", "description", "status", "responsible_user_id",
    "due_date", "priority", "estimate_hours", "progress_percent", "sprint_id",
  ];

  for (const field of trackableFields) {
    const v = input[field];
    if (v !== undefined) {
      sets.push(`${field} = ?`);
      const newVal = v ?? null;
      vals.push(newVal);
      const oldVal = (old as unknown as Record<string, unknown>)[field];
      if (String(oldVal ?? "") !== String(newVal ?? "")) {
        db.prepare(
          "INSERT INTO task_history (id, task_id, field, old_value, new_value, changed_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
        ).run(newId("hst"), id, field, String(oldVal ?? ""), String(newVal ?? ""), actorId ?? null, now);
      }
    }
  }

  if (input.status && input.status !== old.status) {
    sets.push("status_changed_at = ?");
    vals.push(now);
  }

  vals.push(id);
  db.prepare(`UPDATE tasks SET ${sets.join(", ")} WHERE id = ?`).run(...vals);

  if (input.tag_ids !== undefined) {
    db.prepare("DELETE FROM task_tags WHERE task_id = ?").run(id);
    for (const tagId of input.tag_ids) {
      db.prepare("INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)").run(id, tagId);
    }
  }

  return getTask(id);
}

export function deleteTask(id: string): void {
  const row = db.prepare("SELECT id FROM tasks WHERE id = ?").get(id);
  if (!row) throw new AppError(404, "TASK_NOT_FOUND", "Tarefa não encontrada");
  db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
}

export function moveTask(taskId: string, status: TaskStatus, actorId?: string): Task {
  return updateTask(taskId, { status }, actorId);
}

export function getKanbanColumns() {
  return db.prepare("SELECT * FROM kanban_rules ORDER BY column_order").all();
}

export function addComment(taskId: string, body: string, authorId?: string): Comment {
  const task = db.prepare("SELECT id FROM tasks WHERE id = ?").get(taskId);
  if (!task) throw new AppError(404, "TASK_NOT_FOUND", "Tarefa não encontrada");
  const id = newId("cmt");
  const now = nowIso();
  db.prepare(
    "INSERT INTO comments (id, task_id, author_user_id, body, kind, created_at) VALUES (?, ?, ?, ?, 'comentario', ?)"
  ).run(id, taskId, authorId ?? null, body, now);
  const row = db.prepare(
    "SELECT c.*, u.name as author_name FROM comments c LEFT JOIN users u ON u.id = c.author_user_id WHERE c.id = ?"
  ).get(id) as Comment;
  return row;
}

export interface BatchUpdateResult {
  updated: number;
  failed: number;
  errors: Array<{ id: string; reason: string }>;
}

export function batchUpdateTasks(taskIds: string[], updates: Partial<CreateTaskInput>, actorId?: string): BatchUpdateResult {
  const result: BatchUpdateResult = { updated: 0, failed: 0, errors: [] };
  for (const id of taskIds) {
    try {
      updateTask(id, updates as UpdateTaskInput, actorId);
      result.updated++;
    } catch (e) {
      result.failed++;
      result.errors.push({ id, reason: (e as Error).message });
    }
  }
  return result;
}
