import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "../api/endpoints/projects";
import { useAuthStore } from "../stores/useAuthStore";
import { fmtDate, projectStatusLabel } from "../lib/format";
import { Gauge } from "../components/charts/Gauge";
import type { CreateProjectInput, UpdateProjectInput, Project } from "@shared/schemas";
import { Plus, X, Check, ExternalLink, Pencil } from "lucide-react";

function CreateProjectModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [budget, setBudget] = useState("");
  const [err, setErr] = useState("");

  const create = useMutation({
    mutationFn: (input: CreateProjectInput) => projectsApi.create(input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["projects"] }); onClose(); },
    onError: (e) => setErr(e instanceof Error ? e.message : "Erro ao criar projeto"),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!code || !name) { setErr("Código e nome são obrigatórios."); return; }
    setErr("");
    create.mutate({
      code: code.toUpperCase(),
      name,
      description: description || null,
      due_date: dueDate || null,
      budget_planned: budget ? parseFloat(budget) : null,
      status: "ativo",
      health_percent: 100,
      scope_done_percent: 0,
      quality_score: 100,
    });
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <h2>Novo projeto</h2>
          <button className="btn btn-ghost" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label className="label">Código (ex: ERP-2025)</label>
            <input className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ERP-2025" required />
          </div>
          <div>
            <label className="label">Nome</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="label">Descrição</label>
            <textarea className="input" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Descrição do projeto..." />
          </div>
          <div>
            <label className="label">Prazo</label>
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Orçamento planejado (R$)</label>
            <input className="input" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="0.00" min="0" step="0.01" />
          </div>
          {err && <div className="auth-error">{err}</div>}
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button type="button" className="btn" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={create.isPending}>
              <Check size={14} /> Criar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? "");
  const [status, setStatus] = useState(project.status);
  const [dueDate, setDueDate] = useState(project.due_date ?? "");
  const [budget, setBudget] = useState(project.budget_planned?.toString() ?? "");
  const [err, setErr] = useState("");

  const update = useMutation({
    mutationFn: (input: UpdateProjectInput) => projectsApi.update(project.id, input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["projects"] }); qc.invalidateQueries({ queryKey: ["project-dashboard", project.id] }); onClose(); },
    onError: (e) => setErr(e instanceof Error ? e.message : "Erro ao atualizar projeto"),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name) { setErr("Nome é obrigatório."); return; }
    setErr("");
    update.mutate({
      name,
      description: description || null,
      status,
      due_date: dueDate || null,
      budget_planned: budget ? parseFloat(budget) : null,
    });
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <h2>Editar projeto</h2>
          <button className="btn btn-ghost" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label className="label">Código</label>
            <input className="input" value={project.code} disabled style={{ opacity: 0.5 }} />
          </div>
          <div>
            <label className="label">Nome</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="label">Descrição</label>
            <textarea className="input" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Descrição do projeto..." />
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as Project["status"])}>
              <option value="ativo">Ativo</option>
              <option value="pausado">Pausado</option>
              <option value="concluido">Concluído</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>
          <div>
            <label className="label">Prazo</label>
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Orçamento planejado (R$)</label>
            <input className="input" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="0.00" min="0" step="0.01" />
          </div>
          {err && <div className="auth-error">{err}</div>}
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button type="button" className="btn" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={update.isPending}>
              <Check size={14} /> Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  ativo: "var(--ok)",
  pausado: "var(--warn)",
  concluido: "var(--info)",
  cancelado: "var(--muted)",
};

export function ProjectsListPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [showCreate, setShowCreate] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const { data: projects = [], isLoading } = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });

  const canCreate = user?.role === "admin" || user?.role === "manager";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26 }}>Projetos</h1>
        {canCreate && (
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> Novo projeto
          </button>
        )}
      </div>

      {isLoading ? (
        <p style={{ color: "var(--muted)" }}>Carregando…</p>
      ) : projects.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p style={{ color: "var(--muted)" }}>Nenhum projeto cadastrado.</p>
          {canCreate && (
            <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => setShowCreate(true)}>
              <Plus size={16} /> Criar primeiro projeto
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
          {projects.map((p) => (
            <div key={p.id} className="card" style={{ cursor: "pointer", transition: "border-color 0.15s" }}
              onClick={() => navigate(`/projetos/${p.id}`)}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                <div>
                  <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17, marginBottom: 2 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{p.code}</div>
                </div>
                {canCreate && (
                  <button
                    className="btn btn-ghost"
                    style={{ padding: 4, borderRadius: 4 }}
                    onClick={(e) => { e.stopPropagation(); setEditProject(p); }}
                    title="Editar projeto"
                  >
                    <Pencil size={14} />
                  </button>
                )}
                <Gauge value={p.health_percent} size={64} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, color: STATUS_COLORS[p.status] ?? "var(--muted)", fontWeight: 600 }}>
                  {projectStatusLabel(p.status)}
                </span>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>{fmtDate(p.due_date)}</span>
              </div>
              {p.description && (
                <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {p.description}
                </p>
              )}
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                <span style={{ fontSize: 12, color: "var(--accent)", display: "flex", alignItems: "center", gap: 4 }}>
                  Abrir <ExternalLink size={12} />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && <CreateProjectModal onClose={() => setShowCreate(false)} />}
      {editProject && <EditProjectModal project={editProject} onClose={() => setEditProject(null)} />}
    </div>
  );
}