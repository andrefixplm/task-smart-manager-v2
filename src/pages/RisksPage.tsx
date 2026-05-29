import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../api/client";
import { projectsApi } from "../api/endpoints/projects";
import type { Risk, CreateRiskInput } from "@shared/schemas";
import { Plus, X, Check } from "lucide-react";

const risksApi = {
  list: (project_id?: string) => apiRequest<Risk[]>("/risks", { query: { project_id } as any }),
  create: (input: CreateRiskInput) => apiRequest<Risk>("/risks", { method: "POST", body: input }),
  update: (id: string, input: Partial<CreateRiskInput>) => apiRequest<Risk>(`/risks/${id}`, { method: "PATCH", body: input }),
};

function riskScore(r: Risk): number { return r.probability * r.impact; }
function riskColor(score: number): string {
  if (score >= 16) return "var(--prio-critico)";
  if (score >= 9) return "var(--danger)";
  if (score >= 4) return "var(--warn)";
  return "var(--ok)";
}

const STATUS_LABELS: Record<string, string> = { aberto: "Aberto", mitigado: "Mitigado", aceito: "Aceito", fechado: "Fechado" };

function CreateRiskModal({ projects, onClose }: { projects: { id: string; name: string }[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [probability, setProbability] = useState(1);
  const [impact, setImpact] = useState(1);
  const mut = useMutation({
    mutationFn: (input: CreateRiskInput) => risksApi.create(input),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["risks"] }); onClose(); },
  });
  return (
    <div className="modal-backdrop">
      <div className="modal" style={{ minWidth: 380 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <h2>Novo risco</h2>
          <button className="btn btn-ghost" onClick={onClose}><X size={18} /></button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label className="label">Projeto</label>
            <select className="select" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div><label className="label">Título</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label className="label">Probabilidade (1–5)</label>
              <input className="input" type="number" min={1} max={5} value={probability} onChange={(e) => setProbability(Number(e.target.value))} />
            </div>
            <div>
              <label className="label">Impacto (1–5)</label>
              <input className="input" type="number" min={1} max={5} value={impact} onChange={(e) => setImpact(Number(e.target.value))} />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button className="btn" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" disabled={!title || !projectId || mut.isPending}
              onClick={() => mut.mutate({ project_id: projectId, title, probability, impact, status: "aberto" })}>
              <Check size={14} /> Criar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RisksPage() {
  const qc = useQueryClient();
  const [projectId, setProjectId] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const { data: projects = [] } = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const { data: risks = [], isLoading } = useQuery({
    queryKey: ["risks", projectId],
    queryFn: () => risksApi.list(projectId || undefined),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => risksApi.update(id, { status: status as any }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["risks"] }),
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26 }}>Riscos</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus size={16} /> Novo risco</button>
      </div>

      <div style={{ marginBottom: 16 }}>
        <select className="select" style={{ maxWidth: 220 }} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">Todos os projetos</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {isLoading ? <p style={{ color: "var(--muted)" }}>Carregando…</p> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {risks.length === 0 && <p style={{ color: "var(--muted)", fontSize: 13 }}>Nenhum risco cadastrado.</p>}
          {risks.map((r) => {
            const score = riskScore(r);
            const color = riskColor(score);
            return (
              <div key={r.id} className="card" style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: "var(--radius)", background: color + "22",
                  display: "grid", placeItems: "center", fontWeight: 700, fontSize: 16, color, flexShrink: 0,
                }}>
                  {score}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, marginBottom: 2 }}>{r.title}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    Prob: {r.probability} × Impacto: {r.impact} · {r.owner_name ?? "Sem dono"}
                  </div>
                </div>
                <select className="select" style={{ width: 120 }} value={r.status}
                  onChange={(e) => updateMut.mutate({ id: r.id, status: e.target.value })}>
                  {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && <CreateRiskModal projects={projects} onClose={() => setShowCreate(false)} />}
    </div>
  );
}
