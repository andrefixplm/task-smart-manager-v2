import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { getWorkload, getKanbanAnalytics } from "../services/analyticsService";
import { getProjectDashboard } from "../services/projectService";

const router = Router();
router.use(requireAuth);

router.get("/dashboard", (_req, res) => {
  res.json(getKanbanAnalytics());
});

router.get("/project/:id", (req, res) => {
  res.json(getProjectDashboard(req.params.id as string));
});

router.get("/workload", (req, res) => {
  const { from, to, project_id } = req.query as { from?: string; to?: string; project_id?: string };
  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  res.json(getWorkload(from ?? thirtyDaysAgo, to ?? today, project_id));
});

router.get("/kanban", (_req, res) => {
  res.json(getKanbanAnalytics());
});

export default router;
