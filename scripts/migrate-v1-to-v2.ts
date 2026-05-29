/**
 * Migra dados do SQLite V1 (../data/task-smart-manager.sqlite) para o banco V2 (./data/tsm.sqlite).
 * Seguro para rodar múltiplas vezes — pula registros já existentes.
 */
import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../server/db"; // inicializa migrations V2
import { db as v2 } from "../server/db";
import { newId } from "../server/utils/ids";
import { nowIso } from "../server/utils/dates";
import { hashPassword } from "../server/services/authService";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const V1_PATH = path.resolve(__dirname, "../../data/task-smart-manager.sqlite");
const v1 = new Database(V1_PATH, { readonly: true });

console.log("[migrate] lendo V1:", V1_PATH);

// ── 1. Projeto LEGACY ──────────────────────────────────────────────────────
const LEGACY_CODE = "LEGACY";
const existingProject = v2.prepare("SELECT id FROM projects WHERE code = ?").get(LEGACY_CODE) as { id: string } | undefined;
const projectId = existingProject?.id ?? (() => {
  const id = newId("prj");
  const now = nowIso();
  v2.prepare(
    `INSERT INTO projects (id, code, name, description, status, health_percent, due_date, budget_planned, budget_actual, scope_done_percent, quality_score, owner_user_id, created_at, updated_at)
     VALUES (?, ?, 'Tarefas Migradas V1', 'Dados importados da versão anterior', 'ativo', 100, NULL, NULL, NULL, 0, 100, NULL, ?, ?)`
  ).run(id, LEGACY_CODE, now, now);
  console.log("[migrate] projeto LEGACY criado:", id);
  return id;
})();

// ── 2. Usuários ──────────────────────────────────────────────────────────────
const v1Users = v1.prepare("SELECT * FROM users").all() as Array<{
  id: string; name: string; email: string | null; role: string | null; is_blocked: number; created_at: string;
}>;

let usersCreated = 0;
const tempPassword = hashPassword("Mudar@2025!");
for (const u of v1Users) {
  const email = u.email?.toLowerCase() || `${u.id}@legacy.tsm`;
  const existingUser = v2.prepare("SELECT id FROM users WHERE id = ?").get(u.id);
  if (existingUser) continue;
  const now = nowIso();
  v2.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, is_blocked, last_login_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`
  ).run(u.id, u.name, email, tempPassword, "member", u.is_blocked, u.created_at, now);
  usersCreated++;
}
console.log(`[migrate] usuários: ${usersCreated} criados, ${v1Users.length - usersCreated} já existiam`);

// ── 3. Kanban rules ──────────────────────────────────────────────────────────
const v1Rules = v1.prepare("SELECT * FROM kanban_rules").all() as Array<{
  status: string; label: string; wip_limit: number | null; column_order: number; is_hidden: number;
}>;
let rulesCreated = 0;
for (const r of v1Rules) {
  const existing = v2.prepare("SELECT status FROM kanban_rules WHERE status = ?").get(r.status);
  if (existing) continue;
  v2.prepare(
    "INSERT INTO kanban_rules (status, label, wip_limit, column_order, is_hidden) VALUES (?, ?, ?, ?, ?)"
  ).run(r.status, r.label, r.wip_limit, r.column_order, r.is_hidden);
  rulesCreated++;
}
console.log(`[migrate] kanban_rules: ${rulesCreated} criadas`);

// ── 4. Tarefas ───────────────────────────────────────────────────────────────
const v1Tasks = v1.prepare("SELECT * FROM tasks").all() as Array<{
  id: string; title: string; description: string | null; status: string;
  responsible_user_id: string | null; due_date: string | null; priority: string;
  external_ref: string | null; created_at: string; updated_at: string; status_changed_at: string;
}>;

// Sequência para código de tarefa
const maxSeq = (v2.prepare(
  "SELECT COALESCE(MAX(CAST(SUBSTR(code, INSTR(code,'T')+1) AS INTEGER)), 0) as s FROM tasks WHERE project_id = ?"
).get(projectId) as { s: number }).s;
let seq = maxSeq;

const PRIORITY_MAP: Record<string, string> = {
  media: "medio", medio: "medio",
  baixo: "baixo", alto: "alto", critico: "critico",
};

let tasksCreated = 0;
for (const t of v1Tasks) {
  const existing = v2.prepare("SELECT id FROM tasks WHERE id = ?").get(t.id);
  if (existing) continue;
  seq++;
  const year = new Date(t.created_at).getFullYear();
  const code = `${LEGACY_CODE}-${year}-T${String(seq).padStart(3, "0")}`;
  const priority = PRIORITY_MAP[t.priority] ?? "medio";
  v2.prepare(
    `INSERT INTO tasks
      (id, code, project_id, sprint_id, title, description, status, responsible_user_id, due_date, priority,
       estimate_hours, progress_percent, external_ref, created_at, updated_at, status_changed_at)
     VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, NULL, 0, ?, ?, ?, ?)`
  ).run(
    t.id, code, projectId, t.title, t.description, t.status,
    t.responsible_user_id, t.due_date, priority,
    t.external_ref, t.created_at, t.updated_at, t.status_changed_at
  );
  tasksCreated++;
}
console.log(`[migrate] tarefas: ${tasksCreated} criadas`);

// ── 5. Comentários ───────────────────────────────────────────────────────────
const v1Comments = v1.prepare("SELECT * FROM comments").all() as Array<{
  id: string; task_id: string; author_user_id: string | null; body: string; kind: string; created_at: string;
}>;
let commentsCreated = 0;
for (const c of v1Comments) {
  const existing = v2.prepare("SELECT id FROM comments WHERE id = ?").get(c.id);
  if (existing) continue;
  v2.prepare(
    "INSERT INTO comments (id, task_id, author_user_id, body, kind, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(c.id, c.task_id, c.author_user_id, c.body, c.kind, c.created_at);
  commentsCreated++;
}
console.log(`[migrate] comentários: ${commentsCreated} criados`);

// ── 6. Histórico ─────────────────────────────────────────────────────────────
const v1History = v1.prepare("SELECT * FROM task_history").all() as Array<{
  id: string; task_id: string; field: string; old_value: string | null; new_value: string | null; created_at: string;
}>;
let historyCreated = 0;
for (const h of v1History) {
  const existing = v2.prepare("SELECT id FROM task_history WHERE id = ?").get(h.id);
  if (existing) continue;
  v2.prepare(
    "INSERT INTO task_history (id, task_id, field, old_value, new_value, changed_by, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?)"
  ).run(h.id, h.task_id, h.field, h.old_value, h.new_value, h.created_at);
  historyCreated++;
}
console.log(`[migrate] histórico: ${historyCreated} registros criados`);

console.log("\n[migrate] ✓ Concluído. Usuários migrados têm senha temporária: Mudar@2025!");
console.log("[migrate] Solicite que os usuários alterem a senha no primeiro acesso.\n");
