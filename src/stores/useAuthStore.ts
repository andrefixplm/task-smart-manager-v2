import { create } from "zustand";
import type { User, LoginInput } from "@shared/schemas";
import { authApi } from "../api/endpoints/auth";

interface AuthState {
  user: User | null;
  status: "idle" | "loading" | "ready";
  error: string | null;
  bootstrap: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "idle",
  error: null,
  bootstrap: async () => {
    set({ status: "loading" });
    try {
      const { user } = await authApi.me();
      set({ user, status: "ready", error: null });
    } catch {
      set({ user: null, status: "ready", error: null });
    }
  },
  login: async (input) => {
    set({ error: null });
    try {
      const { user } = await authApi.login(input);
      set({ user, error: null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Falha no login";
      set({ error: msg });
      throw err;
    }
  },
  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      /* noop */
    }
    set({ user: null });
  },
  clearError: () => set({ error: null }),
}));
