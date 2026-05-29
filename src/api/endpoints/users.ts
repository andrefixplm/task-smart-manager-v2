import { apiRequest } from "../client";
import type { User, CreateUserInput, UpdateUserInput } from "@shared/schemas";

export const usersApi = {
  list: () => apiRequest<User[]>("/users"),
  get: (id: string) => apiRequest<User>(`/users/${id}`),
  create: (input: CreateUserInput) => apiRequest<User>("/users", { method: "POST", body: input }),
  update: (id: string, input: UpdateUserInput) => apiRequest<User>(`/users/${id}`, { method: "PATCH", body: input }),
  delete: (id: string) => apiRequest<void>(`/users/${id}`, { method: "DELETE" }),
};
