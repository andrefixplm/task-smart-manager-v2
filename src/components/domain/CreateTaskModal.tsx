import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi } from "../../api/endpoints/tasks";
import { projectsApi } from "../../api/endpoints/projects";
import { usersApi } from "../../api/endpoints/users";
import { fmtDate, statusLabel, priorityLabel } from "../../lib/format";
import type { CreateTaskInput } from "@shared/schemas";
import { X, Check } from "lucide-react";

interface Props {
  onClose: () => void;
  defaultProjectId?: string;
  defaultStatus?: string;
}

const STATUSES = ["nao_iniciada", "levantamento", "em_desenvolvimento", "concluida", "cancelada"] as const;
const PRIORITIES = ["baixo", "medio", "alto", "critico"] as const;

export function CreateTaskModal({ onClose, defaultProjectId, defaultStatus }: Props) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState(defaultProjectId || "");
  const [status, setStatus] = useState<string>(defaultStatus || "nao_iniciada");
  const [priority, setPriority] = useState<string>("medio");
  const [responsibleId, setResponsibleId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [err, setErr] = useState("");

  const { data: projects = [] } = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const { data: users = [] } = useQuery({ queryKey: ["users"], queryFn: usersApi.list });

  const create = useMutation({
    mutationFn: (input: CreateTaskInput) => tasksApi.create(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks-all"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : "Erro ao criar tarefa"),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setErr("Título é obrigatório."); return; }
    if (!projectId) { setErr("Projeto é obrigatório."); return; }
    setErr("");
    create.mutate({
      project_id: projectId,
      title: title.trim(),
      description: description.trim() || undefined,
      status: status as CreateTaskInput["status"],
      priority: priority as CreateTaskInput["priority"],
      responsible_user_id: responsibleId || undefined,
      due_date: dueDate || undefined,
    } as CreateTaskInput);
  }

  return (
    <div className="modal-backdrop">
      <div className="modal" style={{ maxWidth: 520 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <h2>Nova tarefa</h2>
          <button className="btn btn-ghost" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Título */}
          <div>
            <label className="label">Título *</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Validar dados do servidor de produção"
              required
              autoFocus
            />
          </div>

          {/* Projeto */}
          <div>
            <label className="label">Projeto *</label>
            <select
              className="select"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              required
            >
              <option value="">Selecione o projeto</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
              ))}
            </select>
          </div>

          {/* Descrição */}
          <div>
            <label className="label">Descrição</label>
            <textarea
              className="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o que precisa ser feito…"
              rows={3}
              style={{ resize: "vertical" }}
            />
          </div>

          {/* Status e Prioridade */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="label">Status</label>
              <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{statusLabel(s)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Prioridade</label>
              <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{priorityLabel(p)}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Responsável e Prazo */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="label">Responsável</label>
              <select className="select" value={responsibleId} onChange={(e) => setResponsibleId(e.target.value)}>
                <option value="">—</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Prazo</label>
              <input
                className="input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          {err && <div className="auth-error">{err}</div>}

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 4 }}>
            <button type="button" className="btn" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={create.isPending}>
              <Check size={14} /> {create.isPending ? "Criando…" : "Criar tarefa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}