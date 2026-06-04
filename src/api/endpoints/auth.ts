import { apiRequest } from "../client";
import type { AuthResponse, LoginInput, ChangePasswordInput } from "@shared/schemas";

export const authApi = {
  login: (input: LoginInput) => apiRequest<AuthResponse>("/auth/login", { method: "POST", body: input }),
  logout: () => apiRequest<void>("/auth/logout", { method: "POST" }),
  me: () => apiRequest<AuthResponse>("/auth/me"),
  refresh: () => apiRequest<AuthResponse>("/auth/refresh", { method: "POST" }),
  changePassword: (input: ChangePasswordInput) => apiRequest<void>("/auth/change-password", { method: "POST", body: input }),
};
