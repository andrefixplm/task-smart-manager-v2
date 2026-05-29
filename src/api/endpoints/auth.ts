import { apiRequest } from "../client";
import type { AuthResponse, LoginInput } from "@shared/schemas";

export const authApi = {
  login: (input: LoginInput) => apiRequest<AuthResponse>("/auth/login", { method: "POST", body: input }),
  logout: () => apiRequest<void>("/auth/logout", { method: "POST" }),
  me: () => apiRequest<AuthResponse>("/auth/me"),
  refresh: () => apiRequest<AuthResponse>("/auth/refresh", { method: "POST" }),
};
