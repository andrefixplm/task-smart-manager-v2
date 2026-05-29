import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { tasksApi } from "../api/endpoints/tasks";
import { projectsApi } from "../api/endpoints/projects";
import { fmtDate, statusLabel, priorityLabel, isOverdue } from "../lib/format";
import { Download } from "lucide-react";

function downloadCsv(rows: string[][], filename: string): void {
  const content = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["﻿" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export function ReportsPage() {
  const [projectId, setProjectId] = useState("");

  const { data: projects = [] } = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks-report", projectId],
    queryFn: () => tasksApi.list({ project_id: projectId || undefined }),
  });

  function exportCsv() {
    const headers = ["Código", "Título", "Projeto", "Status", "Prioridade", "Responsável", "Prazo", "Progresso", "Estimativa (h)", "Atrasada"];
    const rows = tasks.map((t) => [
      t.code, t.title, t.project_code ?? "", statusLabel(t.status), priorityLabel(t.priority),
      t.responsible_name ?? "", t.due_date ?? "", String(t.progress_percent), String(t.estimate_hours ?? ""),
      isOverdue(t.due_date, t.status) ? "Sim" : "Não",
    ]);
    downloadCsv([headers, ...rows], `relatorio-tarefas-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26 }}>Relatórios</h1>
        <button className="btn btn-primary" onClick={exportCsv} disabled={tasks.length === 0}>
          <Download size={16} /> Exportar CSV
        </button>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <select className="select" style={{ maxWidth: 220 }} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">Todos os projetos</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <span style={{ alignSelf: "center", fontSize: 13, color: "var(--muted)" }}>{tasks.length} tarefa{tasks.length !== 1 ? "s" : ""}</span>
      </div>

      {isLoading ? (
        <p style={{ color: "var(--muted)" }}>Carregando…</p>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--rail)", borderBottom: "1px solid var(--line)" }}>
                {["Código", "Título", "Projeto", "Status", "Prioridade", "Responsável", "Prazo", "%"].map((h) => (
                  <th key={h} style={{ padding: "8px 12px", textAlign: "left", fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const od = isOverdue(t.due_date, t.status);
                return (
                  <tr key={t.id} style={{ borderBottom: "1px solid var(--line)" }}>
                    <td style={{ padding: "8px 12px", fontSize: 11, fontFamily: "monospace", color: "var(--muted)" }}>{t.code}</td>
                    <td style={{ padding: "8px 12px", fontSize: 12, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</td>
                    <td style={{ padding: "8px 12px", fontSize: 11, color: "var(--muted)" }}>{t.project_code}</td>
                    <td style={{ padding: "8px 12px", fontSize: 12 }}>{statusLabel(t.status)}</td>
                    <td style={{ padding: "8px 12px", fontSize: 11 }}>{priorityLabel(t.priority)}</td>
                    <td style={{ padding: "8px 12px", fontSize: 12, color: "var(--muted)" }}>{t.responsible_name ?? "—"}</td>
                    <td style={{ padding: "8px 12px", fontSize: 12, color: od ? "var(--danger)" : "var(--muted)" }}>{fmtDate(t.due_date)}</td>
                    <td style={{ padding: "8px 12px", fontSize: 12 }}>{t.progress_percent}%</td>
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
