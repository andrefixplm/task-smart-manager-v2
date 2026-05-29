import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { CreateProjectSchema, UpdateProjectSchema } from "../../shared/schemas";
import {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  getProjectDashboard,
} from "../services/projectService";

const router = Router();
router.use(requireAuth);

router.get("/", (_req, res) => {
  res.json(listProjects());
});

router.get("/:id", (req, res) => {
  res.json(getProject(req.params.id as string));
});

router.get("/:id/dashboard", (req, res) => {
  res.json(getProjectDashboard(req.params.id as string));
});

router.post("/", requireRole("manager"), (req, res) => {
  const input = CreateProjectSchema.parse(req.body);
  res.status(201).json(createProject(input));
});

router.patch("/:id", requireRole("manager"), (req, res) => {
  const input = UpdateProjectSchema.parse(req.body);
  res.json(updateProject(req.params.id as string, input));
});

router.delete("/:id", requireRole("admin"), (req, res) => {
  deleteProject(req.params.id as string);
  res.status(204).end();
});

export default router;
