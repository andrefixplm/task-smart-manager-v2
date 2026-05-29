import { Gauge } from "../charts/Gauge";
import type { Project } from "@shared/schemas";
import { fmtDate, fmtCurrency, projectStatusLabel } from "../../lib/format";

interface Props {
  project: Project;
  totals?: {
    tasks: number;
    completed: number;
    in_progress: number;
    overdue: number;
    cancelled: number;
  };
}

function MetricRow({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--line)", fontSize: 13 }}>
      <span style={{ color: "var(--muted)" }}>{label}</span>
      <span style={{ color: warn ? "var(--danger)" : "var(--text)", fontWeight: 500 }}>{value}</span>
    </div>
  );
}

export function ProjectHealthCard({ project, totals }: Props) {
  const overdue = totals?.overdue ?? 0;
  return (
    <div className="card" style={{ minWidth: 220 }}>
      <div style={{ fontWeight: 600, marginBottom: 12, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--muted)" }}>
        Saúde do projeto
      </div>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
        <Gauge value={project.health_percent} size={110} label="Saúde geral" />
      </div>
      <MetricRow label="Status" value={projectStatusLabel(project.status)} />
      <MetricRow label="Prazo" value={fmtDate(project.due_date)} warn={overdue > 0} />
      <MetricRow label="Orçamento" value={fmtCurrency(project.budget_planned)} />
      <MetricRow label="Escopo" value={`${project.scope_done_percent}%`} />
      <MetricRow label="Qualidade" value={`${project.quality_score}%`} />
      {totals && (
        <>
          <div style={{ marginTop: 12, fontWeight: 600, fontSize: 12, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Tarefas
          </div>
          <MetricRow label="Total" value={String(totals.tasks)} />
          <MetricRow label="Concluídas" value={`${totals.completed} (${totals.tasks ? Math.round((totals.completed / totals.tasks) * 100) : 0}%)`} />
          <MetricRow label="Em andamento" value={String(totals.in_progress)} />
          <MetricRow label="Atrasadas" value={String(overdue)} warn={overdue > 0} />
          <MetricRow label="Canceladas" value={String(totals.cancelled)} />
        </>
      )}
    </div>
  );
}
