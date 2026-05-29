import type { RequestHandler } from "express";
import { AppError } from "./errorHandler";
import { verifyToken, findUserById, publicUser } from "../services/authService";
import type { Role, User } from "../../shared/schemas";

declare module "express-serve-static-core" {
  interface Request {
    user?: User;
  }
}

const ROLE_RANK: Record<Role, number> = { viewer: 0, member: 1, manager: 2, admin: 3 };

export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.tsm_token as string | undefined;
  if (!token) throw new AppError(401, "AUTH_REQUIRED", "Autenticacao requerida");
  const payload = verifyToken(token);
  if (payload.type === "refresh") {
    throw new AppError(401, "WRONG_TOKEN_TYPE", "Token invalido");
  }
  const row = findUserById(payload.sub);
  if (!row) throw new AppError(401, "USER_NOT_FOUND", "Usuario inexistente");
  if (row.is_blocked) throw new AppError(403, "USER_BLOCKED", "Usuario bloqueado");
  req.user = publicUser(row);
  next();
};

export function requireRole(minRole: Role): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new AppError(401, "AUTH_REQUIRED", "Autenticacao requerida");
    if (ROLE_RANK[req.user.role] < ROLE_RANK[minRole]) {
      throw new AppError(403, "FORBIDDEN", "Permissao insuficiente");
    }
    next();
  };
}
