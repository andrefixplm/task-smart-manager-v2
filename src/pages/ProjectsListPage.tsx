import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "../api/endpoints/projects";
import { useAuthStore } from "../stores/useAuthStore";
import { fmtDate, projectStatusLabel } from "../lib/format";
import { Gauge } from "../components/charts/Gauge";
import type { CreateProjectInput } from "@shared/schemas";
import { Plus, X, Check, ExternalLink } from "lucide-react";

function CreateProjectModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [dueDate, setDueDate] = useState("");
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
    create.mutate({ code: code.toUpperCase(), name, due_date: dueDate || null, status: "ativo", health_percent: 100, scope_done_percent: 0, quality_score: 100 });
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
            <label className="label">Prazo</label>
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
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
    </div>
  );
}
