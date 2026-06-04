import { Router } from "express";
import { LoginSchema, ChangePasswordSchema } from "../../shared/schemas";
import {
  loginUser,
  signAccessToken,
  signRefreshToken,
  verifyToken,
  findUserById,
  publicUser,
  verifyPassword,
  hashPassword,
} from "../services/authService";
import { AppError } from "../middleware/errorHandler";
import { requireAuth } from "../middleware/auth";
import { loginLimiter } from "../middleware/rateLimit";

const router = Router();

const COOKIE_SECURE = process.env.COOKIE_SECURE === "true";
const ACCESS_COOKIE = "tsm_token";
const REFRESH_COOKIE = "tsm_refresh";
const ACCESS_MAX_AGE = 15 * 60 * 1000;
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function setAuthCookies(res: import("express").Response, access: string, refresh: string): void {
  res.cookie(ACCESS_COOKIE, access, {
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    maxAge: ACCESS_MAX_AGE,
    path: "/",
  });
  res.cookie(REFRESH_COOKIE, refresh, {
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    maxAge: REFRESH_MAX_AGE,
    path: "/api/auth",
  });
}

router.post("/login", loginLimiter, (req, res) => {
  const input = LoginSchema.parse(req.body);
  const { user, access, refresh } = loginUser(input.email, input.password);
  setAuthCookies(res, access, refresh);
  res.json({ user });
});

router.post("/logout", (_req, res) => {
  res.clearCookie(ACCESS_COOKIE, { path: "/" });
  res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });
  res.status(204).end();
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post("/refresh", (req, res) => {
  const token = req.cookies?.tsm_refresh as string | undefined;
  if (!token) throw new AppError(401, "AUTH_REQUIRED", "Refresh token ausente");
  const payload = verifyToken(token);
  if (payload.type !== "refresh") throw new AppError(401, "WRONG_TOKEN_TYPE", "Token invalido");
  const row = findUserById(payload.sub);
  if (!row) throw new AppError(401, "USER_NOT_FOUND", "Usuario inexistente");
  if (row.is_blocked) throw new AppError(403, "USER_BLOCKED", "Usuario bloqueado");
  const user = publicUser(row);
  setAuthCookies(res, signAccessToken(user), signRefreshToken(user));
  res.json({ user });
});

router.post("/change-password", requireAuth, (req, res) => {
  const input = ChangePasswordSchema.parse(req.body);
  const { changePassword } = require("../services/authService");
  changePassword(req.user!.id, input.current_password, input.new_password);
  res.status(204).end();
});

export default router;
