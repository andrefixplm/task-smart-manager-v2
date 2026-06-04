import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./db";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
import authRoutes from "./routes/auth.routes";
import usersRoutes from "./routes/users.routes";
import projectsRoutes from "./routes/projects.routes";
import sprintsRoutes from "./routes/sprints.routes";
import tasksRoutes from "./routes/tasks.routes";
import tagsRoutes from "./routes/tags.routes";
import risksRoutes from "./routes/risks.routes";
import attachmentsRoutes from "./routes/attachments.routes";
import kanbanRoutes from "./routes/kanban.routes";
import analyticsRoutes from "./routes/analytics.routes";
import importRoutes from "./routes/import.routes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

const app = express();
const PORT = Number(process.env.PORT || 3333);
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "*").split(",").map((s) => s.trim());

app.use(
  cors({
    origin: ALLOWED_ORIGINS.includes("*") ? "*" : ALLOWED_ORIGINS,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "tsm-v2", time: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/projects", projectsRoutes);
app.use("/api/sprints", sprintsRoutes);
app.use("/api/tasks", tasksRoutes);
app.use("/api/tags", tagsRoutes);
app.use("/api/risks", risksRoutes);
app.use("/api", attachmentsRoutes);
app.use("/api/kanban", kanbanRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/import", importRoutes);

// SPA fallback — serve index.html for non-API routes
const DIST_PATH = path.join(__dirname, "..", "dist");
app.use(express.static(DIST_PATH));
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(DIST_PATH, "index.html"), (err) => {
    if (!err) return;
    if ((err as any).code === "ENOENT") return next();
    next(err);
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`[api] TSM V2 ouvindo em http://0.0.0.0:${PORT}`);
});
