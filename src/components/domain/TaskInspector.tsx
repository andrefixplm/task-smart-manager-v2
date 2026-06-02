import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi } from "../../api/endpoints/tasks";
import { fmtDate, fmtRelative, priorityLabel, statusLabel } from "../../lib/format";
import { useAuthStore } from "../../stores/useAuthStore";
import type { UpdateTaskInput } from "@shared/schemas";
import { X, Zap, MessageSquare, History, Paperclip, ChevronDown, Upload, File } from "lucide-react";

interface Props {
  taskId: string;
  projectId: string;
  onClose: () => void;
}

const TABS = ["Detalhes", "Comentários", "Histórico", "Anexos"] as const;
type Tab = typeof TABS[number];

const FILE_UPLOAD_ENDPOINT = "/api/tasks";

export function TaskInspector({ taskId, onClose }: Props) {
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const [tab, setTab] = useState<Tab>("Detalhes");
  const [commentBody, setCommentBody] = useState("");
  const [uploading, setUploading] = useState(false);

  // ── Global paste handler for image attachments ──────────────────────────
  useEffect(() => {
    const handler = (e: ClipboardEvent) => {
      const items = Array.from(e.clipboardData?.items ?? []);
      const imageItem = items.find((it) => it.type.startsWith("image/"));
      if (!imageItem) return;
      const file = imageItem.getAsFile();
      if (!file) {
        console.warn("[paste] image item but getAsFile returned null");
        return;
      }
      e.preventDefault();
      setUploading(true);
      const form = new FormData();
      form.append("file", file, `paste-${Date.now()}.png`);
      fetch(`${FILE_UPLOAD_ENDPOINT}/${taskId}/attachments`, {
        method: "POST",
        credentials: "include",
        body: form,
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then(() => console.log("[paste] upload success"))
        .catch((err) => console.error("[paste] upload failed:", err))
        .finally(() => {
          setUploading(false);
          qc.invalidateQueries({ queryKey: ["task-detail", taskId] });
        });
    };
    document.addEventListener("paste", handler);
    return () => document.removeEventListener("paste", handler);
  }, [taskId]);

  const { data: detail, isLoading } = useQuery({
    queryKey: ["task-detail", taskId],
    queryFn: () => tasksApi.get(taskId),
  });

  const updateMut = useMutation({
    mutationFn: (input: UpdateTaskInput) => tasksApi.update(taskId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["task-detail", taskId] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const commentMut = useMutation({
    mutationFn: (body: string) => tasksApi.addComment(taskId, { body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["task-detail", taskId] });
      setCommentBody("");
    },
  });

  if (isLoading || !detail) {
    return (
      <div style={{ width: 340, background: "var(--rail)", borderLeft: "1px solid var(--line)", padding: 20 }}>
        <p style={{ color: "var(--muted)" }}>Carregando…</p>
      </div>
    );
  }

  const { task, comments, history, attachments } = detail;

  const PRIORITY_OPTIONS = ["baixo", "medio", "alto", "critico"] as const;

  return (
    <div style={{
      position: "fixed", right: 0, top: 56, bottom: 0,
      width: 360, background: "var(--rail)", borderLeft: "1px solid var(--line)",
      overflowY: "auto", zIndex: 50, display: "flex", flexDirection: "column",
    }}>
      {/* Cabeçalho */}
      <div style={{ padding: "16px 16px 12px", borderBottom: "1px solid var(--line)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 17, lineHeight: 1.3, flex: 1, paddingRight: 8 }}>
            {task.title}
          </h2>
          <button className="btn btn-ghost" style={{ padding: 4 }} onClick={onClose}><X size={16} /></button>
        </div>
        <div style={{ fontSize: 11, color: "var(--muted)", fontFamily: "monospace", marginTop: 4 }}>{task.code}</div>
        <div style={{ marginTop: 8 }}>
          <span style={{
            fontSize: 12, padding: "2px 8px", borderRadius: 4,
            background: "rgba(90,163,216,0.15)", color: "var(--info)",
          }}>
            {statusLabel(task.status)}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--line)", padding: "0 8px" }}>
        {TABS.map((t) => (
          <button key={t} className="btn btn-ghost" style={{
            padding: "8px 12px", fontSize: 13,
            color: tab === t ? "var(--accent)" : "var(--muted)",
            borderBottom: tab === t ? "2px solid var(--accent)" : "2px solid transparent",
            borderRadius: 0,
          }} onClick={() => setTab(t)}>
            {t === "Comentários" && <MessageSquare size={13} style={{ marginRight: 4 }} />}
            {t === "Histórico" && <History size={13} style={{ marginRight: 4 }} />}
            {t === "Anexos" && <Paperclip size={13} style={{ marginRight: 4 }} />}
            {t}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, padding: 16, overflowY: "auto" }}>
        {tab === "Detalhes" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {/* Responsável */}
            <Field label="Responsável">{task.responsible_name ?? "—"}</Field>
            {/* Prazo */}
            <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--line)", fontSize: 13, alignItems: "center" }}>
              <span style={{ color: "var(--muted)" }}>Prazo</span>
              <input
                type="date"
                className="input"
                style={{ width: "auto", padding: "2px 6px", fontSize: 13 }}
                value={task.due_date ? task.due_date.split("T")[0] : ""}
                onChange={(e) => updateMut.mutate({ due_date: e.target.value || null })}
              />
            </div>
            {/* Prioridade */}
            <div>
              <div className="label">Prioridade</div>
              <select className="select" value={task.priority}
                onChange={(e) => updateMut.mutate({ priority: e.target.value as any })}>
                {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{priorityLabel(p)}</option>)}
              </select>
            </div>
            {/* Progresso */}
            <div>
              <div className="label">Progresso ({task.progress_percent}%)</div>
              <input type="range" min={0} max={100} step={5} value={task.progress_percent}
                onChange={(e) => updateMut.mutate({ progress_percent: Number(e.target.value) })}
                style={{ width: "100%" }} />
            </div>
            {/* Estimativa */}
            {task.estimate_hours != null && <Field label="Estimativa">{task.estimate_hours}h</Field>}
            {/* Tags */}
            {(task.tags ?? []).length > 0 && (
              <div>
                <div className="label">Tags</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {(task.tags ?? []).map((tg) => (
                    <span key={tg.id} style={{
                      background: tg.color + "33", color: tg.color,
                      border: `1px solid ${tg.color}66`,
                      fontSize: 11, padding: "2px 8px", borderRadius: 10,
                    }}>
                      {tg.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {/* Descrição */}
            {task.description && (
              <div>
                <div className="label">Descrição</div>
                <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }}>{task.description}</p>
              </div>
            )}
            {/* Próxima ação */}
            {task.next_action && (
              <div style={{ background: "var(--accent-soft)", border: "1px solid rgba(229,185,54,0.3)", borderRadius: "var(--radius)", padding: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                  <Zap size={14} style={{ color: "var(--accent)" }} />
                  <span style={{ fontSize: 12, color: "var(--accent)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    Próxima ação sugerida
                  </span>
                </div>
                <p style={{ fontSize: 13, margin: 0 }}>{task.next_action}</p>
              </div>
            )}
          </div>
        )}

        {tab === "Comentários" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {comments.length === 0 && <p style={{ color: "var(--muted)", fontSize: 13 }}>Sem comentários.</p>}
            {comments.map((c) => (
              <div key={c.id} style={{ borderBottom: "1px solid var(--line)", paddingBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <strong style={{ fontSize: 13 }}>{c.author_name ?? "Sistema"}</strong>
                  <span style={{ fontSize: 11, color: "var(--muted)" }}>{fmtRelative(c.created_at)}</span>
                </div>
                <p style={{ fontSize: 13, margin: 0, lineHeight: 1.5 }}>{c.body}</p>
              </div>
            ))}
            <div>
              <textarea
                className="textarea"
                placeholder="Adicionar comentário…"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
              />
              <button
                className="btn btn-primary"
                style={{ marginTop: 8, width: "100%" }}
                disabled={!commentBody.trim() || commentMut.isPending}
                onClick={() => commentMut.mutate(commentBody.trim())}
              >
                Comentar
              </button>
            </div>
          </div>
        )}

        {tab === "Histórico" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {history.length === 0 && <p style={{ color: "var(--muted)", fontSize: 13 }}>Sem alterações.</p>}
            {history.map((h) => (
              <div key={h.id} style={{ fontSize: 12, color: "var(--muted)", padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <strong style={{ color: "var(--text)" }}>{h.changed_by_name ?? "Sistema"}</strong>
                  <span>{fmtRelative(h.created_at)}</span>
                </div>
                <span>{h.field}: <s>{h.old_value}</s> → {h.new_value}</span>
              </div>
            ))}
          </div>
        )}

        {tab === "Anexos" && (
          <div>
            <input
              type="file"
              id="file-upload"
              style={{ display: "none" }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploading(true);
                try {
                  const form = new FormData();
                  form.append("file", file);
                  const res = await fetch(`${FILE_UPLOAD_ENDPOINT}/${taskId}/attachments`, {
                    method: "POST",
                    credentials: "include",
                    body: form,
                  });
                  if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.error || `Erro ${res.status}`);
                  }
                  qc.invalidateQueries({ queryKey: ["task-detail", taskId] });
                } catch (err) {
                  console.error("[upload] failed:", err);
                } finally {
                  setUploading(false);
                  e.target.value = "";
                }
              }}
            />
            <label
              htmlFor="file-upload"
              className="btn"
              style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", marginBottom: 12 }}
            >
              <Upload size={14} /> {uploading ? "Enviando..." : "Anexar arquivo"}
            </label>
            {uploading && (
              <div style={{ fontSize: 11, color: "var(--accent)", marginBottom: 6 }}>
                📎 Enviando imagem…
              </div>
            )}
            {attachments.length === 0 && !uploading && <p style={{ color: "var(--muted)", fontSize: 13 }}>Nenhum anexo. Cole uma imagem (Ctrl+V) ou anexe um arquivo.</p>}
            {attachments.map((a) => (
              <div key={a.id} style={{ fontSize: 13, padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <a
                    href={`/api/attachments/${a.id}/download`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: "flex", alignItems: "center", gap: 5, flex: 1, overflow: "hidden", textDecoration: "none", color: "inherit" }}
                    title="Baixar anexo"
                  >
                    <File size={14} style={{ flexShrink: 0, color: "var(--accent)" }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 500 }}>{a.filename}</span>
                  </a>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: "2px 6px", fontSize: 11, color: "var(--danger)", flexShrink: 0 }}
                    onClick={async () => {
                      await fetch(`${FILE_UPLOAD_ENDPOINT}/${taskId}/attachments/${a.id}`, {
                        method: "DELETE",
                        credentials: "include",
                      });
                      qc.invalidateQueries({ queryKey: ["task-detail", taskId] });
                    }}
                  >
                    ×
                  </button>
                </div>
                <div style={{ color: "var(--muted)", fontSize: 11, marginTop: 2 }}>
                  {(a.size_bytes / 1024).toFixed(1)} KB · {fmtRelative(a.created_at)}
                  {a.mime?.startsWith("image/") && <span style={{ marginLeft: 6 }}>🖼️</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--line)", fontSize: 13 }}>
      <span style={{ color: "var(--muted)" }}>{label}</span>
      <span style={{ fontWeight: 500 }}>{children}</span>
    </div>
  );
}
