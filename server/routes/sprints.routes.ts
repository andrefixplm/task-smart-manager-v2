import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { CreateSprintSchema, UpdateSprintSchema } from "../../shared/schemas";
import { db } from "../db";
import { AppError } from "../middleware/errorHandler";
import { newId } from "../utils/ids";
import { nowIso } from "../utils/dates";

const router = Router();
router.use(requireAuth);

router.get("/", (req, res) => {
  const { project_id } = req.query as { project_id?: string };
  const rows = project_id
    ? db.prepare("SELECT * FROM sprints WHERE project_id = ? ORDER BY start_date DESC").all(project_id)
    : db.prepare("SELECT * FROM sprints ORDER BY start_date DESC").all();
  res.json(rows);
});

router.get("/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM sprints WHERE id = ?").get(req.params.id as string);
  if (!row) throw new AppError(404, "SPRINT_NOT_FOUND", "Sprint não encontrada");
  res.json(row);
});

router.post("/", requireRole("manager"), (req, res) => {
  const input = CreateSprintSchema.parse(req.body);
  const project = db.prepare("SELECT id FROM projects WHERE id = ?").get(input.project_id);
  if (!project) throw new AppError(404, "PROJECT_NOT_FOUND", "Projeto não encontrado");
  const id = newId("spr");
  const now = nowIso();
  db.prepare(
    "INSERT INTO sprints (id, project_id, name, goal, start_date, end_date, capacity_hours, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(id, input.project_id, input.name, input.goal ?? null, input.start_date, input.end_date, input.capacity_hours ?? null, now);
  res.status(201).json(db.prepare("SELECT * FROM sprints WHERE id = ?").get(id));
});

router.patch("/:id", requireRole("manager"), (req, res) => {
  const sprint = db.prepare("SELECT * FROM sprints WHERE id = ?").get(req.params.id as string) as any;
  if (!sprint) throw new AppError(404, "SPRINT_NOT_FOUND", "Sprint não encontrada");
  const input = UpdateSprintSchema.parse(req.body);
  const sets: string[] = [];
  const vals: unknown[] = [];
  const fields: Array<keyof typeof input> = ["name", "goal", "start_date", "end_date", "capacity_hours"];
  for (const f of fields) {
    const v = input[f];
    if (v !== undefined) { sets.push(`${f} = ?`); vals.push(v ?? null); }
  }
  if (sets.length) {
    vals.push(req.params.id as string);
    db.prepare(`UPDATE sprints SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
  }
  res.json(db.prepare("SELECT * FROM sprints WHERE id = ?").get(req.params.id as string));
});

router.delete("/:id", requireRole("manager"), (req, res) => {
  const sprint = db.prepare("SELECT id FROM sprints WHERE id = ?").get(req.params.id as string);
  if (!sprint) throw new AppError(404, "SPRINT_NOT_FOUND", "Sprint não encontrada");
  db.prepare("DELETE FROM sprints WHERE id = ?").run(req.params.id as string);
  res.status(204).end();
});

export default router;
