import { db } from "../db";
import { AppError } from "../middleware/errorHandler";
import { hashPassword, publicUser, findUserById, type DbUserRow } from "./authService";
import { newId } from "../utils/ids";
import { nowIso } from "../utils/dates";
import type { User, UpdateUserInput, CreateUserInput } from "../../shared/schemas";

export function listUsers(): User[] {
  const rows = db.prepare("SELECT * FROM users ORDER BY name COLLATE NOCASE").all() as DbUserRow[];
  return rows.map(publicUser);
}

export function getUser(id: string): User {
  const row = findUserById(id);
  if (!row) throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  return publicUser(row);
}

export function createUserAdmin(input: CreateUserInput): User {
  const existing = db.prepare("SELECT id FROM users WHERE lower(email) = lower(?)").get(input.email);
  if (existing) throw new AppError(409, "EMAIL_TAKEN", "Email já cadastrado");
  const id = newId("usr");
  const now = nowIso();
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, is_blocked, last_login_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, NULL, ?, ?)`
  ).run(id, input.name.trim(), input.email.toLowerCase(), hashPassword(input.password), input.role, now, now);
  return publicUser(findUserById(id)!);
}

export function updateUserAdmin(id: string, input: UpdateUserInput): User {
  const row = findUserById(id);
  if (!row) throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  const now = nowIso();
  const sets: string[] = ["updated_at = ?"];
  const vals: unknown[] = [now];
  if (input.name !== undefined)       { sets.push("name = ?");          vals.push(input.name.trim()); }
  if (input.email !== undefined)      { sets.push("email = ?");         vals.push(input.email.toLowerCase()); }
  if (input.role !== undefined)       { sets.push("role = ?");          vals.push(input.role); }
  if (input.is_blocked !== undefined) { sets.push("is_blocked = ?");    vals.push(input.is_blocked); }
  if (input.password !== undefined)   { sets.push("password_hash = ?"); vals.push(hashPassword(input.password)); }
  vals.push(id);
  db.prepare(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
  return publicUser(findUserById(id)!);
}

export function deleteUser(id: string): void {
  const row = findUserById(id);
  if (!row) throw new AppError(404, "USER_NOT_FOUND", "Usuário não encontrado");
  const tx = db.transaction(() => {
    db.prepare("UPDATE tasks SET responsible_user_id = NULL WHERE responsible_user_id = ?").run(id);
    db.prepare("UPDATE projects SET owner_user_id = NULL WHERE owner_user_id = ?").run(id);
    db.prepare("DELETE FROM users WHERE id = ?").run(id);
  });
  tx();
}
