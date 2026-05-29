import { apiRequest } from "../client";
import type { Project, CreateProjectInput, UpdateProjectInput, ProjectDashboard } from "@shared/schemas";

export const projectsApi = {
  list: () => apiRequest<Project[]>("/projects"),
  get: (id: string) => apiRequest<Project>(`/projects/${id}`),
  dashboard: (id: string) => apiRequest<ProjectDashboard>(`/projects/${id}/dashboard`),
  create: (input: CreateProjectInput) => apiRequest<Project>("/projects", { method: "POST", body: input }),
  update: (id: string, input: UpdateProjectInput) =>
    apiRequest<Project>(`/projects/${id}`, { method: "PATCH", body: input }),
  delete: (id: string) => apiRequest<void>(`/projects/${id}`, { method: "DELETE" }),
};
