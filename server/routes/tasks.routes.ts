import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { CreateTaskSchema, UpdateTaskSchema, MoveTaskSchema, CreateCommentSchema, UpdateKanbanColumnSchema, BatchUpdateTasksSchema } from "../../shared/schemas";
import {
  listTasks, getTask, getTaskDetail, createTask, updateTask, deleteTask, moveTask, batchUpdateTasks,
  getKanbanColumns, addComment,
} from "../services/taskService";
import { db } from "../db";
import { AppError } from "../middleware/errorHandler";

const router = Router();
router.use(requireAuth);

// Tarefas
router.get("/", (req, res) => {
  const { project_id, sprint_id, status, assignee, search, overdue, tag } = req.query as Record<string, string>;
  res.json(listTasks({ project_id, sprint_id, status, assignee, search, overdue: overdue === "true", tag }));
});

router.post("/", (req, res) => {
  const input = CreateTaskSchema.parse(req.body);
  res.status(201).json(createTask(input, req.user?.id));
});

router.get("/:id", (req, res) => {
  res.json(getTaskDetail(req.params.id as string));
});

router.patch("/:id", (req, res) => {
  const input = UpdateTaskSchema.parse(req.body);
  res.json(updateTask(req.params.id as string, input, req.user?.id));
});

router.delete("/:id", requireRole("manager"), (req, res) => {
  deleteTask(req.params.id as string);
  res.status(204).end();
});

// Edição em lote
router.patch("/batch/update", (req, res) => {
  const input = BatchUpdateTasksSchema.parse(req.body);
  const result = batchUpdateTasks(input.task_ids, input.updates, req.user?.id);
  res.json(result);
});

// Comentários
router.get("/:id/comments", (req, res) => {
  const comments = db.prepare(
    "SELECT c.*, u.name as author_name FROM comments c LEFT JOIN users u ON u.id = c.author_user_id WHERE c.task_id = ? ORDER BY c.created_at ASC"
  ).all(req.params.id as string);
  res.json(comments);
});

router.post("/:id/comments", (req, res) => {
  const input = CreateCommentSchema.parse(req.body);
  res.status(201).json(addComment(req.params.id as string, input.body, req.user?.id));
});

export default router;
