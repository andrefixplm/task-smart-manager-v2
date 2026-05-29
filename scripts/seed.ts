import "../server/db";
import { createUser, findUserByEmail } from "../server/services/authService";
import { db } from "../server/db";
import { nowIso } from "../server/utils/dates";
import { newId } from "../server/utils/ids";

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@tsm.local";
const ADMIN_NAME = process.env.SEED_ADMIN_NAME || "Administrador";

function randomPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 14; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function seed(): void {
  const existing = findUserByEmail(ADMIN_EMAIL);
  if (existing) {
    console.log(`[seed] admin ja existe: ${ADMIN_EMAIL}`);
    return;
  }
  const password = randomPassword();
  const admin = createUser({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password,
    role: "admin",
  });
  console.log("");
  console.log("====================================================");
  console.log("[seed] admin criado");
  console.log("  email   :", admin.email);
  console.log("  senha   :", password);
  console.log("  GUARDE ESTA SENHA — nao sera mostrada novamente");
  console.log("====================================================");
  console.log("");

  // Projeto demo
  const projectId = newId("prj");
  const now = nowIso();
  db.prepare(
    `INSERT INTO projects
      (id, code, name, description, status, health_percent, due_date, scope_done_percent, quality_score, owner_user_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'ativo', 72, ?, 65, 92, ?, ?, ?)`
  ).run(
    projectId,
    "ERP",
    "ERP Corporativo",
    "Projeto demonstrativo de implantacao ERP",
    "2025-12-31",
    admin.id,
    now,
    now
  );
  console.log("[seed] projeto demo criado: ERP Corporativo");
}

seed();
