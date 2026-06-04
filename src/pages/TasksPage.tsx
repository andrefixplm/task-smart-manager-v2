import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi } from "../api/endpoints/tasks";
import { projectsApi } from "../api/endpoints/projects";
import { usersApi } from "../api/endpoints/users";
import { fmtDate, statusLabel, priorityLabel, isOverdue } from "../lib/format";
import { Search, Filter, CheckSquare, Square, X, ArrowRight, Plus } from "lucide-react";
import { CreateTaskModal } from "../components/domain/CreateTaskModal";

const STATUSES = ["nao_iniciada", "levantamento", "em_desenvolvimento", "concluida", "cancelada"] as const;
const PRIORITIES = ["baixo", "medio", "alto", "critico"] as const;

export function TasksPage() {
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [projectId, setProjectId] = useState("");
  const [overdue, setOverdue] = useState(searchParams.get("overdue") === "true");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [batchStatus, setBatchStatus] = useState("");
  const [batchPriority, setBatchPriority] = useState("");
  const [batchAssignee, setBatchAssignee] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const { data: projects = [] } = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const { data: users = [] } = useQuery({ queryKey: ["users"], queryFn: usersApi.list });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks-all", search, status, projectId, overdue],
    queryFn: () => tasksApi.list({
      search: search || undefined,
      status: status || undefined,
      project_id: projectId || undefined,
      overdue: overdue || undefined,
    }),
  });

  const batchMutation = useMutation({
    mutationFn: () => {
      const updates: Record<string, unknown> = {};
      if (batchStatus) updates.status = batchStatus;
      if (batchPriority) updates.priority = batchPriority;
      if (batchAssignee) updates.responsible_user_id = batchAssignee === "__clear__" ? null : batchAssignee;
      return tasksApi.batchUpdate(Array.from(selected), updates as never);
    },
    onSuccess: (res) => {
      setSelected(new Set());
      setBatchStatus(""); setBatchPriority(""); setBatchAssignee("");
      qc.invalidateQueries({ queryKey: ["tasks-all"] });
      alert(`Atualizadas: ${res.updated}, Falhas: ${res.failed}`);
    },
  });

  const toggleAll = () => {
    if (selected.size === tasks.length) setSelected(new Set());
    else setSelected(new Set(tasks.map(t => t.id)));
  };

  const toggleOne = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const PRIO_COLOR: Record<string, string> = {
    baixo: "var(--prio-baixo)", medio: "var(--prio-medio)",
    alto: "var(--prio-alto)", critico: "var(--prio-critico)",
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26 }}>Tarefas</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> Nova tarefa
        </button>
      </div>

      {/* Batch action bar */}
      {selected.size > 0 && (
        <div className="card" style={{ marginBottom: 16, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", background: "var(--accent-color)11", border: "1px solid var(--accent-color)33" }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{selected.size} selecionada(s)</span>
          <div style={{ width: 1, height: 20, background: "var(--line)" }} />
          <ArrowRight size={14} style={{ color: "var(--muted)" }} />

          <select className="select" style={{ flex: "0 0 160px" }} value={batchStatus} onChange={e => setBatchStatus(e.target.value)}>
            <option value="">Novo status</option>
            {STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>

          <select className="select" style={{ flex: "0 0 140px" }} value={batchPriority} onChange={e => setBatchPriority(e.target.value)}>
            <option value="">Nova prioridade</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{priorityLabel(p)}</option>)}
          </select>

          <select className="select" style={{ flex: "0 0 180px" }} value={batchAssignee} onChange={e => setBatchAssignee(e.target.value)}>
            <option value="">Novo responsável</option>
            <option value="__clear__">— Limpar</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>

          <button className="btn btn-primary" style={{ fontSize: 12 }} disabled={batchMutation.isPending}
            onClick={() => batchMutation.mutate()}>
            {batchMutation.isPending ? "Aplicando…" : "Aplicar"}
          </button>

          <button className="btn btn-ghost" style={{ marginLeft: "auto", padding: "6px" }}
            onClick={() => setSelected(new Set())} title="Limpar seleção">
            <X size={16} />
          </button>
        </div>
      )}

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
                <th style={{ padding: "10px 14px", width: 40 }}>
                  <button onClick={toggleAll} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", display: "grid", placeItems: "center" }}>
                    {selected.size === tasks.length ? <CheckSquare size={16} /> : <Square size={16} />}
                  </button>
                </th>
                {["Código", "Título", "Projeto", "Status", "Prioridade", "Responsável", "Prazo"].map((h) => (
                  <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: 12, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const od = isOverdue(t.due_date, t.status);
                const checked = selected.has(t.id);
                return (
                  <tr key={t.id} style={{ borderBottom: "1px solid var(--line)", background: checked ? "var(--accent-color)11" : "" }}>
                    <td style={{ padding: "10px 14px" }}>
                      <button onClick={() => toggleOne(t.id)} style={{ background: "none", border: "none", cursor: "pointer", color: checked ? "var(--accent-color)" : "var(--muted)", display: "grid", placeItems: "center" }}>
                        {checked ? <CheckSquare size={16} /> : <Square size={16} />}
                      </button>
                    </td>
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

      {showCreate && <CreateTaskModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}