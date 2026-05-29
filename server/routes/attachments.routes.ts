import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { requireAuth } from "../middleware/auth";
import { db } from "../db";
import { AppError } from "../middleware/errorHandler";
import { newId } from "../utils/ids";
import { nowIso } from "../utils/dates";

const UPLOADS_DIR = process.env.UPLOADS_DIR || "./data/uploads";
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const unique = `${newId("att")}_${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    cb(null, unique);
  },
});

const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

const router = Router();
router.use(requireAuth);

router.get("/tasks/:id/attachments", (req, res) => {
  const rows = db.prepare(
    `SELECT a.*, u.name as uploaded_by_name FROM attachments a
     LEFT JOIN users u ON u.id = a.uploaded_by
     WHERE a.task_id = ? ORDER BY a.created_at DESC`
  ).all(req.params.id as string);
  res.json(rows);
});

router.post("/tasks/:id/attachments", upload.single("file"), (req, res) => {
  if (!req.file) throw new AppError(400, "NO_FILE", "Nenhum arquivo enviado");
  const taskId = req.params.id as string;
  const task = db.prepare("SELECT id FROM tasks WHERE id = ?").get(taskId);
  if (!task) {
    fs.unlinkSync(req.file.path);
    throw new AppError(404, "TASK_NOT_FOUND", "Tarefa não encontrada");
  }
  const id = newId("att");
  const now = nowIso();
  db.prepare(
    `INSERT INTO attachments (id, task_id, filename, mime, size_bytes, storage_path, uploaded_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, taskId, req.file.originalname, req.file.mimetype, req.file.size, req.file.path, req.user?.id ?? null, now);
  res.status(201).json(db.prepare("SELECT * FROM attachments WHERE id = ?").get(id));
});

router.delete("/tasks/:id/attachments/:attId", (req, res) => {
  const att = db.prepare("SELECT * FROM attachments WHERE id = ? AND task_id = ?").get(
    req.params.attId as string, req.params.id as string
  ) as { storage_path: string } | undefined;
  if (!att) throw new AppError(404, "ATTACHMENT_NOT_FOUND", "Anexo não encontrado");
  try { fs.unlinkSync(att.storage_path); } catch { /* arquivo pode não existir */ }
  db.prepare("DELETE FROM attachments WHERE id = ?").run(req.params.attId as string);
  res.status(204).end();
});

router.get("/attachments/:id/download", (req, res) => {
  const att = db.prepare("SELECT * FROM attachments WHERE id = ?").get(req.params.id as string) as {
    filename: string; mime: string; storage_path: string; task_id: string;
  } | undefined;
  if (!att) throw new AppError(404, "ATTACHMENT_NOT_FOUND", "Anexo não encontrado");
  res.setHeader("Content-Disposition", `attachment; filename="${att.filename}"`);
  res.setHeader("Content-Type", att.mime);
  res.sendFile(path.resolve(att.storage_path));
});

export default router;
