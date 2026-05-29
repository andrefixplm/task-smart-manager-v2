import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi } from "../api/endpoints/tasks";
import { projectsApi } from "../api/endpoints/projects";
import { apiRequest } from "../api/client";
import { fmtRelative } from "../lib/format";
import { Upload, Download, Trash2 } from "lucide-react";
import type { Attachment } from "@shared/schemas";

export function DocumentsPage() {
  const qc = useQueryClient();
  const [projectId, setProjectId] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");

  const { data: projects = [] } = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks-docs", projectId],
    queryFn: () => tasksApi.list({ project_id: projectId || undefined }),
    enabled: true,
  });
  const { data: attachments = [] } = useQuery({
    queryKey: ["attachments", selectedTaskId],
    queryFn: () => apiRequest<Attachment[]>(`/tasks/${selectedTaskId}/attachments`),
    enabled: !!selectedTaskId,
  });

  const uploadMut = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return apiRequest<Attachment>(`/tasks/${selectedTaskId}/attachments`, {
        method: "POST", body: form, isFormData: true,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attachments", selectedTaskId] }),
  });

  const deleteMut = useMutation({
    mutationFn: (attId: string) => apiRequest<void>(`/tasks/${selectedTaskId}/attachments/${attId}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attachments", selectedTaskId] }),
  });

  return (
    <div>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26, marginBottom: 16 }}>Documentos</h1>

      <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 20 }}>
        {/* Seletor de tarefa */}
        <div>
          <div style={{ marginBottom: 10 }}>
            <label className="label">Projeto</label>
            <select className="select" value={projectId} onChange={(e) => { setProjectId(e.target.value); setSelectedTaskId(""); }}>
              <option value="">Todos</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Tarefa</label>
            <select className="select" value={selectedTaskId} onChange={(e) => setSelectedTaskId(e.target.value)}>
              <option value="">Selecionar…</option>
              {tasks.map((t) => <option key={t.id} value={t.id}>{t.code} — {t.title}</option>)}
            </select>
          </div>
        </div>

        {/* Área de anexos */}
        <div>
          {!selectedTaskId ? (
            <div className="card" style={{ textAlign: "center", padding: 40 }}>
              <p style={{ color: "var(--muted)" }}>Selecione uma tarefa para ver os anexos.</p>
            </div>
          ) : (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{attachments.length} anexo{attachments.length !== 1 ? "s" : ""}</span>
                <label className="btn btn-primary" style={{ cursor: "pointer" }}>
                  <Upload size={14} /> Enviar arquivo
                  <input type="file" hidden onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadMut.mutate(f);
                    e.target.value = "";
                  }} />
                </label>
              </div>
              {uploadMut.isPending && <p style={{ color: "var(--muted)", fontSize: 13 }}>Enviando…</p>}
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {attachments.map((a) => (
                  <div key={a.id} className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, fontSize: 13 }}>{a.filename}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>
                        {(a.size_bytes / 1024).toFixed(1)} KB · {a.uploaded_by_name ?? "Desconhecido"} · {fmtRelative(a.created_at)}
                      </div>
                    </div>
                    <a href={`/api/attachments/${a.id}/download`} className="btn btn-ghost" style={{ padding: "4px 8px" }} title="Download">
                      <Download size={14} />
                    </a>
                    <button className="btn btn-ghost" style={{ padding: "4px 8px", color: "var(--danger)" }}
                      title="Remover"
                      onClick={() => { if (confirm("Remover anexo?")) deleteMut.mutate(a.id); }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
