import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { CreateRiskSchema, UpdateRiskSchema } from "../../shared/schemas";
import { db } from "../db";
import { AppError } from "../middleware/errorHandler";
import { newId } from "../utils/ids";
import { nowIso } from "../utils/dates";

const router = Router();
router.use(requireAuth);

router.get("/", (req, res) => {
  const { project_id } = req.query as { project_id?: string };
  const rows = project_id
    ? db.prepare(
        `SELECT r.*, u.name as owner_name FROM risks r
         LEFT JOIN users u ON u.id = r.owner_user_id
         WHERE r.project_id = ? ORDER BY r.created_at DESC`
      ).all(project_id)
    : db.prepare(
        `SELECT r.*, u.name as owner_name FROM risks r
         LEFT JOIN users u ON u.id = r.owner_user_id
         ORDER BY r.created_at DESC`
      ).all();
  res.json(rows);
});

router.get("/:id", (req, res) => {
  const row = db.prepare(
    "SELECT r.*, u.name as owner_name FROM risks r LEFT JOIN users u ON u.id = r.owner_user_id WHERE r.id = ?"
  ).get(req.params.id as string);
  if (!row) throw new AppError(404, "RISK_NOT_FOUND", "Risco não encontrado");
  res.json(row);
});

router.post("/", requireRole("manager"), (req, res) => {
  const input = CreateRiskSchema.parse(req.body);
  const project = db.prepare("SELECT id FROM projects WHERE id = ?").get(input.project_id);
  if (!project) throw new AppError(404, "PROJECT_NOT_FOUND", "Projeto não encontrado");
  const id = newId("rsk");
  const now = nowIso();
  db.prepare(
    `INSERT INTO risks (id, project_id, title, description, probability, impact, status, owner_user_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, input.project_id, input.title, input.description ?? null, input.probability, input.impact, input.status, input.owner_user_id ?? null, now, now);
  res.status(201).json(db.prepare("SELECT * FROM risks WHERE id = ?").get(id));
});

router.patch("/:id", requireRole("manager"), (req, res) => {
  const risk = db.prepare("SELECT * FROM risks WHERE id = ?").get(req.params.id as string);
  if (!risk) throw new AppError(404, "RISK_NOT_FOUND", "Risco não encontrado");
  const input = UpdateRiskSchema.parse(req.body);
  const now = nowIso();
  const sets: string[] = ["updated_at = ?"];
  const vals: unknown[] = [now];
  const fieldMap: Record<string, string> = {
    title: "title", description: "description", probability: "probability",
    impact: "impact", status: "status", owner_user_id: "owner_user_id",
  };
  for (const [k, col] of Object.entries(fieldMap)) {
    const v = (input as Record<string, unknown>)[k];
    if (v !== undefined) { sets.push(`${col} = ?`); vals.push(v ?? null); }
  }
  vals.push(req.params.id as string);
  db.prepare(`UPDATE risks SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
  res.json(db.prepare("SELECT * FROM risks WHERE id = ?").get(req.params.id as string));
});

router.delete("/:id", requireRole("manager"), (req, res) => {
  const risk = db.prepare("SELECT id FROM risks WHERE id = ?").get(req.params.id as string);
  if (!risk) throw new AppError(404, "RISK_NOT_FOUND", "Risco não encontrado");
  db.prepare("DELETE FROM risks WHERE id = ?").run(req.params.id as string);
  res.status(204).end();
});

export default router;
