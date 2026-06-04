import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi } from "../../api/endpoints/tasks";
import { TaskCard } from "./TaskCard";
import { TaskInspector } from "./TaskInspector";
import type { KanbanColumn, Task } from "@shared/schemas";
import { statusLabel } from "../../lib/format";
import { AlertTriangle, Plus } from "lucide-react";
import { CreateTaskModal } from "./CreateTaskModal";

interface Props {
  projectId: string;
  columns: KanbanColumn[];
}

export function KanbanBoard({ projectId, columns }: Props) {
  const qc = useQueryClient();
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<string | null>(null);

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: () => tasksApi.list({ project_id: projectId }),
    refetchInterval: 30_000,
  });

  const moveMutation = useMutation({
    mutationFn: tasksApi.move,
    onMutate: async ({ taskId, status }) => {
      await qc.cancelQueries({ queryKey: ["tasks", projectId] });
      const prev = qc.getQueryData<Task[]>(["tasks", projectId]);
      qc.setQueryData<Task[]>(["tasks", projectId], (old = []) =>
        old.map((t) => (t.id === taskId ? { ...t, status: status as any } : t))
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["tasks", projectId], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["tasks", projectId] }),
  });

  const visible = columns.filter((c) => !c.is_hidden).sort((a, b) => a.column_order - b.column_order);

  function tasksByStatus(status: string): Task[] {
    return tasks.filter((t) => t.status === status);
  }

  function handleDrop(e: React.DragEvent, status: string) {
    e.preventDefault();
    if (dragTaskId) {
      moveMutation.mutate({ taskId: dragTaskId, status: status as any });
    }
    setDragTaskId(null);
    setDropTarget(null);
  }

  return (
    <div style={{ display: "flex", gap: 12, overflowX: "auto", alignItems: "flex-start", paddingBottom: 8 }}>
      {visible.map((col) => {
        const colTasks = tasksByStatus(col.status);
        const wipOver = col.wip_limit != null && colTasks.length > col.wip_limit;
        const isTarget = dropTarget === col.status;

        return (
          <div
            key={col.status}
            style={{ minWidth: 240, width: 260, flexShrink: 0 }}
            onDragOver={(e) => { e.preventDefault(); setDropTarget(col.status); }}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(e) => handleDrop(e, col.status)}
          >
            {/* Cabeçalho coluna */}
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "8px 10px", marginBottom: 8,
              background: "var(--panel-3)", borderRadius: "var(--radius)",
              border: isTarget ? "1px solid var(--accent)" : "1px solid var(--line)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{col.label || statusLabel(col.status)}</span>
                <span style={{
                  fontSize: 11, padding: "1px 6px", borderRadius: 10,
                  background: wipOver ? "rgba(216,90,74,0.2)" : "var(--line)",
                  color: wipOver ? "var(--danger)" : "var(--muted)",
                }}>
                  {colTasks.length}{col.wip_limit != null ? `/${col.wip_limit}` : ""}
                </span>
              </div>
              {wipOver && <AlertTriangle size={14} style={{ color: "var(--danger)" }} />}
            </div>

            {/* Cards */}
            <div style={{ minHeight: 60 }}>
              {colTasks.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  onClick={() => setSelectedTaskId(t.id)}
                  onDragStart={(e) => { e.dataTransfer.setData("text/plain", t.id); setDragTaskId(t.id); }}
                />
              ))}
              {wipOver && (
                <div style={{
                  fontSize: 12, color: "var(--danger)", padding: "6px 8px",
                  background: "rgba(216,90,74,0.1)", borderRadius: "var(--radius)", marginBottom: 8,
                  display: "flex", alignItems: "center", gap: 4,
                }}>
                  <AlertTriangle size={12} /> WIP acima do limite!
                </div>
              )}
            </div>

            {/* Nova tarefa */}
            <button
              className="btn btn-ghost"
              style={{ width: "100%", justifyContent: "center", fontSize: 12, marginTop: 4, color: "var(--muted)" }}
              onClick={() => { setCreateDefaultStatus(col.status); setShowCreate(true); }}
            >
              <Plus size={14} /> Nova tarefa
            </button>
          </div>
        );
      })}

      {/* Inspector direito */}
      {selectedTaskId && (
        <TaskInspector
          taskId={selectedTaskId}
          projectId={projectId}
          onClose={() => setSelectedTaskId(null)}
        />
      )}

      {showCreate && (
        <CreateTaskModal
          onClose={() => setShowCreate(false)}
          defaultProjectId={projectId}
          defaultStatus={createDefaultStatus ?? undefined}
        />
      )}
    </div>
  );
}
