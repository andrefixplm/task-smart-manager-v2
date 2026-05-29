import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { MoveTaskSchema, UpdateKanbanColumnSchema } from "../../shared/schemas";
import { moveTask, getKanbanColumns } from "../services/taskService";
import { db } from "../db";
import { AppError } from "../middleware/errorHandler";

const router = Router();
router.use(requireAuth);

router.post("/move", (req, res) => {
  const { taskId, status } = MoveTaskSchema.parse(req.body);
  // Valida WIP
  const rule = db.prepare("SELECT wip_limit FROM kanban_rules WHERE status = ?").get(status) as { wip_limit: number | null } | undefined;
  if (rule?.wip_limit != null) {
    const count = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE status = ? AND id != ?").get(status, taskId) as { c: number }).c;
    if (count >= rule.wip_limit) {
      throw new AppError(422, "WIP_EXCEEDED", `Limite WIP atingido para ${status}: ${rule.wip_limit}`);
    }
  }
  res.json(moveTask(taskId, status, req.user?.id));
});

router.get("/columns", (_req, res) => {
  res.json(getKanbanColumns());
});

router.patch("/columns/:status", requireRole("manager"), (req, res) => {
  const status = req.params.status as string;
  const existing = db.prepare("SELECT status FROM kanban_rules WHERE status = ?").get(status);
  if (!existing) throw new AppError(404, "COLUMN_NOT_FOUND", "Coluna não encontrada");
  const input = UpdateKanbanColumnSchema.parse(req.body);
  const sets: string[] = [];
  const vals: unknown[] = [];
  if (input.label !== undefined) { sets.push("label = ?"); vals.push(input.label); }
  if (input.wip_limit !== undefined) { sets.push("wip_limit = ?"); vals.push(input.wip_limit); }
  if (input.column_order !== undefined) { sets.push("column_order = ?"); vals.push(input.column_order); }
  if (input.is_hidden !== undefined) { sets.push("is_hidden = ?"); vals.push(input.is_hidden); }
  if (sets.length) {
    vals.push(status);
    db.prepare(`UPDATE kanban_rules SET ${sets.join(", ")} WHERE status = ?`).run(...vals);
  }
  res.json(db.prepare("SELECT * FROM kanban_rules WHERE status = ?").get(status));
});

export default router;
