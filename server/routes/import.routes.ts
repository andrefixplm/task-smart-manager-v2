import { Router } from "express";
import multer from "multer";
import { requireAuth, requireRole } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { db } from "../db";
import { createTask } from "../services/taskService";
import type { TaskStatus } from "../../shared/schemas";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// ─── CSV parser RFC 4180 com delimitador ';' ───────────────────────────────

function parseCsvSemicolon(text: string): string[][] {
  const rows: string[][] = [];
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  let i = 0;

  while (i < lines.length) {
    const row: string[] = [];
    while (i < lines.length) {
      if (lines[i] === '"') {
        // campo com aspas
        i++;
        let field = "";
        while (i < lines.length) {
          if (lines[i] === '"' && lines[i + 1] === '"') {
            field += '"';
            i += 2;
          } else if (lines[i] === '"') {
            i++;
            break;
          } else {
            field += lines[i++];
          }
        }
        row.push(field);
      } else {
        // campo sem aspas
        let field = "";
        while (i < lines.length && lines[i] !== ";" && lines[i] !== "\n") {
          field += lines[i++];
        }
        row.push(field.trim());
      }

      if (i < lines.length && lines[i] === ";") {
        i++; // avança o delimitador
      } else {
        break; // fim de linha ou fim de arquivo
      }
    }
    if (i < lines.length && lines[i] === "\n") i++;
    rows.push(row);
  }

  return rows;
}

// ─── Mapeamento de status CSV → V2 ────────────────────────────────────────

const STATUS_MAP: Record<string, TaskStatus> = {
  concluido: "concluida",
  iniciado: "em_desenvolvimento",
  "em andamento": "em_desenvolvimento",
  "em modificação: ": "em_desenvolvimento",
  "em modificação": "em_desenvolvimento",
  "a confirmar": "levantamento",
  planejado: "nao_iniciada",
  confirmado: "em_desenvolvimento",
};

function mapStatus(raw: string): TaskStatus {
  return STATUS_MAP[raw.toLowerCase().trim()] ?? "nao_iniciada";
}

// ─── Parse de data DD/MM/YYYY → ISO ───────────────────────────────────────

function parseDate(raw: string): string | null {
  const m = raw.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  return `${y}-${mo}-${d}`;
}

// ─── Lookup de usuário por nome ────────────────────────────────────────────

function findUserByName(name: string): string | null {
  if (!name.trim()) return null;
  const row = db
    .prepare("SELECT id FROM users WHERE LOWER(name) = LOWER(?) OR LOWER(name) LIKE LOWER(?)")
    .get(name.trim(), `%${name.trim()}%`) as { id: string } | undefined;
  return row?.id ?? null;
}

// ─── POST /api/import/csv ──────────────────────────────────────────────────

router.post(
  "/csv",
  requireAuth,
  requireRole("member"),
  upload.single("file"),
  async (req, res, next) => {
    try {
      const projectId = req.body?.project_id as string | undefined;
      if (!projectId) throw new AppError(400, "project_id obrigatório", "MISSING_PROJECT");

      const project = db.prepare("SELECT id FROM projects WHERE id = ?").get(projectId);
      if (!project) throw new AppError(404, "Projeto não encontrado", "NOT_FOUND");

      if (!req.file) throw new AppError(400, "Arquivo CSV obrigatório", "MISSING_FILE");

      const text = req.file.buffer.toString("utf-8");
      const rows = parseCsvSemicolon(text);

      if (rows.length < 2) {
        res.json({ created: 0, skipped: 0, errors: [] });
        return;
      }

      // Detecta cabeçalho — primeira linha com "Descri" (tolera "Descrição" com encoding variado)
      const header = rows[0].map((h) => h.toLowerCase());
      const idxDesc = header.findIndex((h) => h.includes("descri") || h.includes("título") || h.includes("titulo"));
      const idxItem = header.findIndex((h) => h === "item" || h.includes("item"));
      const idxResp = header.findIndex((h) => h.includes("respons"));
      const idxPrazo = header.findIndex((h) => h.includes("prazo") || h.includes("data"));
      const idxStatus = header.findIndex((h) => h === "status");

      const descCol = idxDesc >= 0 ? idxDesc : 1;
      const itemCol = idxItem >= 0 ? idxItem : 0;
      const respCol = idxResp >= 0 ? idxResp : 2;
      const prazoCol = idxPrazo >= 0 ? idxPrazo : 3;
      const statusCol = idxStatus >= 0 ? idxStatus : 4;

      let created = 0;
      let skipped = 0;
      const errors: { row: number; reason: string }[] = [];

      const dataRows = rows.slice(1);

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNum = i + 2; // 1-based + header

        const title = (row[descCol] ?? "").trim();
        if (!title) {
          skipped++;
          continue;
        }

        const itemRef = (row[itemCol] ?? "").trim();
        const responsavel = (row[respCol] ?? "").trim();
        const prazo = (row[prazoCol] ?? "").trim();
        const statusRaw = (row[statusCol] ?? "").trim();

        const due_date = parseDate(prazo);
        const status = mapStatus(statusRaw);
        const responsible_user_id = findUserByName(responsavel);
        const external_ref = itemRef || null;

        const progress_percent =
          status === "concluida" ? 100 :
          status === "em_desenvolvimento" ? 50 : 0;

        try {
          await createTask(
            {
              project_id: projectId,
              title,
              status,
              due_date,
              responsible_user_id,
              external_ref,
              progress_percent,
              priority: "medio",
            },
            req.user!.id
          );
          created++;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          // external_ref UNIQUE conflict → pula silenciosamente
          if (msg.includes("UNIQUE") && msg.includes("external_ref")) {
            skipped++;
          } else {
            errors.push({ row: rowNum, reason: msg });
          }
        }
      }

      res.json({ created, skipped, errors });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
