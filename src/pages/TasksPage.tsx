import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { tasksApi } from "../api/endpoints/tasks";
import { projectsApi } from "../api/endpoints/projects";
import { fmtDate, statusLabel, priorityLabel, isOverdue } from "../lib/format";
import { Search, Filter } from "lucide-react";

const STATUSES = ["nao_iniciada", "levantamento", "em_desenvolvimento", "concluida", "cancelada"] as const;
const PRIORITIES = ["baixo", "medio", "alto", "critico"] as const;

export function TasksPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [projectId, setProjectId] = useState("");
  const [overdue, setOverdue] = useState(false);

  const { data: projects = [] } = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks-all", search, status, projectId, overdue],
    queryFn: () => tasksApi.list({
      search: search || undefined,
      status: status || undefined,
      project_id: projectId || undefined,
      overdue: overdue || undefined,
    }),
  });

  const PRIO_COLOR: Record<string, string> = {
    baixo: "var(--prio-baixo)", medio: "var(--prio-medio)",
    alto: "var(--prio-alto)", critico: "var(--prio-critico)",
  };

  return (
    <div>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26, marginBottom: 16 }}>Tarefas</h1>

      {/* Filtros */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 240px" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
          <input className="input" style={{ paddingLeft: 32 }} placeholder="Buscar…"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" style={{ flex: "0 0 180px" }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos os status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
        <select className="select" style={{ flex: "0 0 200px" }} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">Todos os projetos</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
          <input type="checkbox" checked={overdue} onChange={(e) => setOverdue(e.target.checked)} />
          Somente atrasadas
        </label>
      </div>

      {isLoading ? (
        <p style={{ color: "var(--muted)" }}>Carregando…</p>
      ) : tasks.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 32 }}>
          <p style={{ color: "var(--muted)" }}>Nenhuma tarefa encontrada.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--rail)", borderBottom: "1px solid var(--line)" }}>
                {["Código", "Título", "Projeto", "Status", "Prioridade", "Responsável", "Prazo"].map((h) => (
                  <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: 12, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const od = isOverdue(t.due_date, t.status);
                return (
                  <tr key={t.id} style={{ borderBottom: "1px solid var(--line)" }}>
                    <td style={{ padding: "10px 14px", fontSize: 11, fontFamily: "monospace", color: "var(--muted)" }}>{t.code}</td>
                    <td style={{ padding: "10px 14px", fontSize: 13, maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</td>
                    <td style={{ padding: "10px 14px", fontSize: 12, color: "var(--muted)" }}>{t.project_code}</td>
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{ fontSize: 12, color: "var(--muted)" }}>{statusLabel(t.status)}</span>
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: PRIO_COLOR[t.priority] }}>
                        {priorityLabel(t.priority).toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: "10px 14px", fontSize: 12, color: "var(--muted)" }}>{t.responsible_name ?? "—"}</td>
                    <td style={{ padding: "10px 14px", fontSize: 12, color: od ? "var(--danger)" : "var(--muted)" }}>
                      {fmtDate(t.due_date)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
