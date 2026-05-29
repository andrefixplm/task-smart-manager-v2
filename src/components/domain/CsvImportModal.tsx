import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload, X, CheckCircle, AlertCircle, FileText } from "lucide-react";
import { tasksApi } from "../../api/endpoints/tasks";
import type { ImportResult } from "@shared/schemas";

interface Props {
  projectId: string;
  onClose: () => void;
}

interface PreviewRow {
  item: string;
  title: string;
  responsavel: string;
  prazo: string;
  statusRaw: string;
  statusMapped: string;
}

const STATUS_MAP: Record<string, string> = {
  concluido: "concluida",
  iniciado: "em_desenvolvimento",
  "em andamento": "em_desenvolvimento",
  "em modificação": "em_desenvolvimento",
  "a confirmar": "levantamento",
  planejado: "nao_iniciada",
  confirmado: "em_desenvolvimento",
};

function mapStatus(raw: string): string {
  return STATUS_MAP[raw.toLowerCase().trim()] ?? "nao_iniciada";
}

function parseCsvPreview(text: string): PreviewRow[] {
  const rows: string[][] = [];
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  let i = 0;

  while (i < lines.length) {
    const row: string[] = [];
    while (i < lines.length) {
      if (lines[i] === '"') {
        i++;
        let field = "";
        while (i < lines.length) {
          if (lines[i] === '"' && lines[i + 1] === '"') { field += '"'; i += 2; }
          else if (lines[i] === '"') { i++; break; }
          else field += lines[i++];
        }
        row.push(field);
      } else {
        let field = "";
        while (i < lines.length && lines[i] !== ";" && lines[i] !== "\n") field += lines[i++];
        row.push(field.trim());
      }
      if (i < lines.length && lines[i] === ";") i++;
      else break;
    }
    if (i < lines.length && lines[i] === "\n") i++;
    rows.push(row);
  }

  if (rows.length < 2) return [];

  const header = rows[0].map((h) => h.toLowerCase());
  const idxDesc = header.findIndex((h) => h.includes("descri") || h.includes("título") || h.includes("titulo"));
  const idxItem = header.findIndex((h) => h === "item");
  const idxResp = header.findIndex((h) => h.includes("respons"));
  const idxPrazo = header.findIndex((h) => h.includes("prazo") || h.includes("data"));
  const idxStatus = header.findIndex((h) => h === "status");

  const descCol = idxDesc >= 0 ? idxDesc : 1;
  const itemCol = idxItem >= 0 ? idxItem : 0;
  const respCol = idxResp >= 0 ? idxResp : 2;
  const prazoCol = idxPrazo >= 0 ? idxPrazo : 3;
  const statusCol = idxStatus >= 0 ? idxStatus : 4;

  return rows
    .slice(1)
    .filter((r) => (r[descCol] ?? "").trim())
    .map((r) => {
      const statusRaw = (r[statusCol] ?? "").trim();
      return {
        item: (r[itemCol] ?? "").trim(),
        title: (r[descCol] ?? "").trim(),
        responsavel: (r[respCol] ?? "").trim(),
        prazo: (r[prazoCol] ?? "").trim(),
        statusRaw,
        statusMapped: mapStatus(statusRaw),
      };
    });
}

const STATUS_LABELS: Record<string, string> = {
  nao_iniciada: "Não iniciada",
  levantamento: "Levantamento",
  em_desenvolvimento: "Em desenvolvimento",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

export function CsvImportModal({ projectId, onClose }: Props) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const importMut = useMutation({
    mutationFn: (f: File) => tasksApi.importCsv(projectId, f),
    onSuccess: (data) => {
      setResult(data);
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["project-dashboard", projectId] });
    },
  });

  function handleFile(f: File) {
    setFile(f);
    setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setPreview(parseCsvPreview(text));
    };
    reader.readAsText(f, "utf-8");
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }

  return (
    <div className="modal-backdrop">
      <div className="modal" style={{ minWidth: 560, maxWidth: 860 }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Upload size={18} color="var(--accent)" />
            <span style={{ fontWeight: 700, fontSize: 16 }}>Importar tarefas via CSV</span>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)" }}>
            <X size={18} />
          </button>
        </div>

        {/* Resultado final */}
        {result && (
          <div style={{ marginBottom: 20 }}>
            <div style={{
              background: result.errors.length === 0 ? "rgba(34,197,94,0.1)" : "rgba(234,179,8,0.1)",
              border: `1px solid ${result.errors.length === 0 ? "var(--ok)" : "var(--warn)"}`,
              borderRadius: 8, padding: "14px 16px", display: "flex", alignItems: "flex-start", gap: 10,
            }}>
              {result.errors.length === 0
                ? <CheckCircle size={18} color="var(--ok)" style={{ flexShrink: 0, marginTop: 1 }} />
                : <AlertCircle size={18} color="var(--warn)" style={{ flexShrink: 0, marginTop: 1 }} />}
              <div>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>
                  {result.created} tarefa{result.created !== 1 ? "s" : ""} criada{result.created !== 1 ? "s" : ""}
                  {result.skipped > 0 && `, ${result.skipped} ignorada${result.skipped !== 1 ? "s" : ""}`}
                </div>
                {result.errors.map((e) => (
                  <div key={e.row} style={{ fontSize: 12, color: "var(--warn)" }}>
                    Linha {e.row}: {e.reason}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button className="btn" onClick={() => { setFile(null); setPreview(null); setResult(null); }}>
                Importar outro
              </button>
              <button className="btn btn-primary" onClick={onClose}>Fechar</button>
            </div>
          </div>
        )}

        {/* Seleção de arquivo */}
        {!result && !preview && (
          <>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              style={{
                border: `2px dashed ${dragOver ? "var(--accent)" : "var(--line)"}`,
                borderRadius: 10, padding: "36px 24px", textAlign: "center", cursor: "pointer",
                background: dragOver ? "rgba(99,102,241,0.06)" : "transparent",
                transition: "border-color 0.15s, background 0.15s",
              }}
            >
              <FileText size={36} color="var(--muted)" style={{ marginBottom: 10 }} />
              <div style={{ fontWeight: 600, marginBottom: 4 }}>Solte o arquivo CSV aqui</div>
              <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 12 }}>ou clique para selecionar</div>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>
                Formato: <code>Item;Descrição;Responsavel;Prazo;Status</code> — delimitador <code>;</code>
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
            />
          </>
        )}

        {/* Preview */}
        {!result && preview && (
          <>
            <div style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
              <FileText size={14} color="var(--accent)" />
              <span style={{ fontSize: 13, color: "var(--muted)" }}>
                {file?.name} — <strong style={{ color: "var(--fg)" }}>{preview.length} tarefa{preview.length !== 1 ? "s" : ""}</strong> encontrada{preview.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div style={{ maxHeight: 320, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 8, marginBottom: 16 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "var(--sidebar)", position: "sticky", top: 0 }}>
                    {["Nº", "Título", "Responsável", "Prazo", "Status"].map((h) => (
                      <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: 600, color: "var(--muted)", borderBottom: "1px solid var(--line)", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((r, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid var(--line)" }}>
                      <td style={{ padding: "6px 10px", color: "var(--muted)", whiteSpace: "nowrap" }}>{r.item}</td>
                      <td style={{ padding: "6px 10px", maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={r.title}>{r.title}</td>
                      <td style={{ padding: "6px 10px", whiteSpace: "nowrap" }}>{r.responsavel || <span style={{ color: "var(--muted)" }}>—</span>}</td>
                      <td style={{ padding: "6px 10px", whiteSpace: "nowrap" }}>{r.prazo || <span style={{ color: "var(--muted)" }}>—</span>}</td>
                      <td style={{ padding: "6px 10px", whiteSpace: "nowrap" }}>
                        <span style={{
                          fontSize: 11, padding: "2px 7px", borderRadius: 4, fontWeight: 600,
                          background: r.statusMapped === "concluida" ? "rgba(34,197,94,0.15)"
                            : r.statusMapped === "em_desenvolvimento" ? "rgba(99,102,241,0.15)"
                            : r.statusMapped === "levantamento" ? "rgba(234,179,8,0.15)"
                            : "rgba(148,163,184,0.15)",
                          color: r.statusMapped === "concluida" ? "var(--ok)"
                            : r.statusMapped === "em_desenvolvimento" ? "var(--accent)"
                            : r.statusMapped === "levantamento" ? "var(--warn)"
                            : "var(--muted)",
                        }}>
                          {STATUS_LABELS[r.statusMapped] ?? r.statusMapped}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {importMut.error && (
              <div style={{ color: "var(--danger)", fontSize: 13, marginBottom: 10 }}>
                {importMut.error instanceof Error ? importMut.error.message : "Erro ao importar"}
              </div>
            )}

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button className="btn" onClick={() => { setFile(null); setPreview(null); }} disabled={importMut.isPending}>
                Voltar
              </button>
              <button
                className="btn btn-primary"
                onClick={() => file && importMut.mutate(file)}
                disabled={importMut.isPending || preview.length === 0}
              >
                {importMut.isPending ? "Importando…" : `Importar ${preview.length} tarefa${preview.length !== 1 ? "s" : ""}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
