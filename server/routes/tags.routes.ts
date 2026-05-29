import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { CreateTagSchema } from "../../shared/schemas";
import { db } from "../db";
import { AppError } from "../middleware/errorHandler";
import { newId } from "../utils/ids";

const router = Router();
router.use(requireAuth);

router.get("/", (_req, res) => {
  res.json(db.prepare("SELECT * FROM tags ORDER BY name").all());
});

router.post("/", requireRole("manager"), (req, res) => {
  const input = CreateTagSchema.parse(req.body);
  const existing = db.prepare("SELECT id FROM tags WHERE lower(name) = lower(?)").get(input.name);
  if (existing) throw new AppError(409, "TAG_EXISTS", "Tag já existe");
  const id = newId("tag");
  db.prepare("INSERT INTO tags (id, name, color) VALUES (?, ?, ?)").run(id, input.name, input.color);
  res.status(201).json(db.prepare("SELECT * FROM tags WHERE id = ?").get(id));
});

router.patch("/:id", requireRole("manager"), (req, res) => {
  const tag = db.prepare("SELECT * FROM tags WHERE id = ?").get(req.params.id as string);
  if (!tag) throw new AppError(404, "TAG_NOT_FOUND", "Tag não encontrada");
  const input = CreateTagSchema.partial().parse(req.body);
  const sets: string[] = [];
  const vals: unknown[] = [];
  if (input.name !== undefined) { sets.push("name = ?"); vals.push(input.name); }
  if (input.color !== undefined) { sets.push("color = ?"); vals.push(input.color); }
  if (sets.length) {
    vals.push(req.params.id as string);
    db.prepare(`UPDATE tags SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
  }
  res.json(db.prepare("SELECT * FROM tags WHERE id = ?").get(req.params.id as string));
});

router.delete("/:id", requireRole("manager"), (req, res) => {
  const tag = db.prepare("SELECT id FROM tags WHERE id = ?").get(req.params.id as string);
  if (!tag) throw new AppError(404, "TAG_NOT_FOUND", "Tag não encontrada");
  db.prepare("DELETE FROM tags WHERE id = ?").run(req.params.id as string);
  res.status(204).end();
});

export default router;
