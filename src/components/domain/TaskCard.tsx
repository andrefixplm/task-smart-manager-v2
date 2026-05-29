import type { Task } from "@shared/schemas";
import { fmtDate, isOverdue, priorityLabel } from "../../lib/format";
import { MessageSquare, Clock, Flame } from "lucide-react";

interface Props {
  task: Task;
  onClick: () => void;
  onDragStart: (e: React.DragEvent) => void;
}

const PRIORITY_COLORS: Record<string, string> = {
  baixo: "var(--prio-baixo)",
  medio: "var(--prio-medio)",
  alto: "var(--prio-alto)",
  critico: "var(--prio-critico)",
};

export function TaskCard({ task, onClick, onDragStart }: Props) {
  const overdue = isOverdue(task.due_date, task.status);
  const pColor = PRIORITY_COLORS[task.priority] ?? "var(--muted)";
  const pLabel = priorityLabel(task.priority).toUpperCase();

  return (
    <div
      className="task-card"
      draggable
      onDragStart={onDragStart}
      onClick={onClick}
      style={{
        background: "var(--panel-2)",
        border: `1px solid var(--line-light)`,
        borderRadius: "var(--radius)",
        padding: "10px 12px",
        cursor: "pointer",
        marginBottom: 8,
        boxShadow: "var(--shadow-sm)",
        borderLeft: `3px solid ${pColor}`,
        transition: "box-shadow 0.12s",
      }}
    >
      {/* Código + prioridade */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <span style={{ fontSize: 11, color: "var(--muted)", fontFamily: "monospace" }}>{task.code}</span>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: pColor,
            border: `1px solid ${pColor}`,
            borderRadius: 3,
            padding: "1px 5px",
          }}
        >
          {pLabel}
        </span>
      </div>

      {/* Título */}
      <div style={{ fontSize: 13, fontWeight: 500, color: "var(--ink)", marginBottom: 8, lineHeight: 1.3 }}>
        {task.title}
      </div>

      {/* Responsável */}
      {task.responsible_name && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
          <div style={{
            width: 20, height: 20, borderRadius: "50%", background: "var(--steel)",
            display: "grid", placeItems: "center", fontSize: 9, fontWeight: 700, color: "var(--ink)",
          }}>
            {task.responsible_name.slice(0, 2).toUpperCase()}
          </div>
          <span style={{ fontSize: 12, color: "var(--ink)" }}>{task.responsible_name}</span>
        </div>
      )}

      {/* Rodapé: prazo + comentários + aging */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
        <span style={{ fontSize: 11, color: overdue ? "var(--danger)" : "var(--muted)", display: "flex", alignItems: "center", gap: 3 }}>
          {task.due_date && <><Clock size={10} /> {fmtDate(task.due_date)}</>}
        </span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {(task.comments_count ?? 0) > 0 && (
            <span style={{ fontSize: 11, color: "var(--muted)", display: "flex", alignItems: "center", gap: 2 }}>
              <MessageSquare size={11} /> {task.comments_count}
            </span>
          )}
          {(task.aging_days ?? 0) > 0 && (
            <span style={{ fontSize: 11, color: "var(--muted)", display: "flex", alignItems: "center", gap: 2 }}>
              <Flame size={11} style={{ color: (task.aging_days ?? 0) > 10 ? "var(--danger)" : "var(--muted)" }} />
              {task.aging_days}d
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
