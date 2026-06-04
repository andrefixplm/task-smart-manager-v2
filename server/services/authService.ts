import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../db";
import { AppError } from "../middleware/errorHandler";
import { nowIso } from "../utils/dates";
import { newId } from "../utils/ids";
import type { Role, User } from "../../shared/schemas";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const JWT_EXPIRES = process.env.JWT_EXPIRES || "15m";
const REFRESH_EXPIRES = process.env.REFRESH_EXPIRES || "7d";
const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS || 12);

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  type?: "access" | "refresh";
}

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, BCRYPT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}

export function signAccessToken(user: Pick<User, "id" | "email" | "role">): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, type: "access" } satisfies JwtPayload,
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES } as jwt.SignOptions
  );
}

export function signRefreshToken(user: Pick<User, "id" | "email" | "role">): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, type: "refresh" } satisfies JwtPayload,
    JWT_SECRET,
    { expiresIn: REFRESH_EXPIRES } as jwt.SignOptions
  );
}

export function verifyToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    throw new AppError(401, "INVALID_TOKEN", "Token invalido ou expirado");
  }
}

export interface DbUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  is_blocked: number;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export function findUserByEmail(email: string): DbUserRow | undefined {
  return db.prepare("SELECT * FROM users WHERE lower(email) = lower(?)").get(email) as DbUserRow | undefined;
}

export function findUserById(id: string): DbUserRow | undefined {
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as DbUserRow | undefined;
}

export function publicUser(u: DbUserRow): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    is_blocked: u.is_blocked,
    last_login_at: u.last_login_at,
    created_at: u.created_at,
    updated_at: u.updated_at,
  };
}

export function loginUser(email: string, password: string): { user: User; access: string; refresh: string } {
  const row = findUserByEmail(email);
  if (!row) throw new AppError(401, "INVALID_CREDENTIALS", "Email ou senha invalidos");
  if (row.is_blocked) throw new AppError(403, "USER_BLOCKED", "Usuario bloqueado");
  if (!verifyPassword(password, row.password_hash)) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Email ou senha invalidos");
  }
  const now = nowIso();
  db.prepare("UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?").run(now, now, row.id);
  const updated = { ...row, last_login_at: now, updated_at: now };
  return {
    user: publicUser(updated),
    access: signAccessToken(updated),
    refresh: signRefreshToken(updated),
  };
}

export function createUser(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
}): User {
  const existing = findUserByEmail(input.email);
  if (existing) throw new AppError(409, "EMAIL_TAKEN", "Email ja cadastrado");
  const id = newId("usr");
  const now = nowIso();
  const hash = hashPassword(input.password);
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, is_blocked, last_login_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, NULL, ?, ?)`
  ).run(id, input.name.trim(), input.email.toLowerCase(), hash, input.role, now, now);
  return publicUser(findUserById(id)!);
}

export function changePassword(userId: string, currentPassword: string, newPassword: string): void {
  const row = findUserById(userId);
  if (!row) throw new AppError(404, "USER_NOT_FOUND", "Usuario inexistente");
  if (!verifyPassword(currentPassword, row.password_hash)) {
    throw new AppError(400, "WRONG_PASSWORD", "Senha atual incorreta");
  }
  const hash = hashPassword(newPassword);
  const now = nowIso();
  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(hash, now, userId);
}
