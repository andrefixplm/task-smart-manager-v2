import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { projectsApi } from "../api/endpoints/projects";
import { tasksApi } from "../api/endpoints/tasks";
import { ProjectHealthCard } from "../components/domain/ProjectHealthCard";
import { KanbanBoard } from "../components/domain/KanbanBoard";
import { CsvImportModal } from "../components/domain/CsvImportModal";
import { fmtDate, projectStatusLabel } from "../lib/format";
import { AlertTriangle, Calendar, Target, Upload } from "lucide-react";

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [showImport, setShowImport] = useState(false);

  const { data: dashboard, isLoading: loadingDash } = useQuery({
    queryKey: ["project-dashboard", id],
    queryFn: () => projectsApi.dashboard(id!),
    enabled: !!id,
  });

  const { data: columns = [] } = useQuery({
    queryKey: ["kanban-columns"],
    queryFn: tasksApi.columns,
  });

  if (loadingDash) return <p style={{ color: "var(--muted)" }}>Carregando projeto…</p>;
  if (!dashboard) return <p style={{ color: "var(--danger)" }}>Projeto não encontrado.</p>;

  const { project, totals } = dashboard;

  return (
    <div>
      {showImport && <CsvImportModal projectId={id!} onClose={() => setShowImport(false)} />}

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>Projetos /</span>
          <span style={{ fontSize: 12, color: "var(--accent)" }}>{project.code}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h1 style={{ fontFamily: "var(--font-display)", fontSize: 28, marginBottom: 4 }}>{project.name}</h1>
            <div style={{ display: "flex", gap: 16, fontSize: 13, color: "var(--muted)" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Target size={14} /> {projectStatusLabel(project.status)}
              </span>
              {project.due_date && (
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <Calendar size={14} /> {fmtDate(project.due_date)}
                </span>
              )}
              {dashboard.active_sprint && (
                <span style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--accent)" }}>
                  <AlertTriangle size={14} /> {dashboard.active_sprint.name}
                </span>
              )}
            </div>
          </div>
          <button
            className="btn"
            style={{ display: "flex", alignItems: "center", gap: 6 }}
            onClick={() => setShowImport(true)}
          >
            <Upload size={14} /> Importar CSV
          </button>
        </div>
      </div>

      {/* Layout: sidebar saúde + kanban */}
      <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 20, alignItems: "start" }}>
        {/* Painel saúde */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <ProjectHealthCard project={project} totals={totals} />
          {dashboard.by_assignee.length > 0 && (
            <div className="card">
              <div style={{ fontWeight: 600, marginBottom: 10, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--muted)" }}>
                Carga de trabalho
              </div>
              {dashboard.by_assignee.map((a) => (
                <div key={a.user_id ?? "none"} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--line)", fontSize: 13 }}>
                  <span>{a.user_name}</span>
                  <span style={{ color: "var(--muted)" }}>{a.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Kanban */}
        <KanbanBoard projectId={id!} columns={columns} />
      </div>
    </div>
  );
}
