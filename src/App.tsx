import { Routes, Route, Navigate } from "react-router-dom";
import { LoginPage } from "./pages/LoginPage";
import { AppShell } from "./layouts/AppShell";
import { ProtectedRoute } from "./layouts/ProtectedRoute";
import { DashboardPage } from "./pages/DashboardPage";
import { ProjectsListPage } from "./pages/ProjectsListPage";
import { ProjectDetailPage } from "./pages/ProjectDetailPage";
import { TasksPage } from "./pages/TasksPage";
import { CalendarPage } from "./pages/CalendarPage";
import { ReportsPage } from "./pages/ReportsPage";
import { RisksPage } from "./pages/RisksPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { TeamPage } from "./pages/TeamPage";
import { SettingsPage } from "./pages/SettingsPage";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/painel" replace />} />
          <Route path="/painel" element={<DashboardPage />} />
          <Route path="/projetos" element={<ProjectsListPage />} />
          <Route path="/projetos/:id" element={<ProjectDetailPage />} />
          <Route path="/tarefas" element={<TasksPage />} />
          <Route path="/calendario" element={<CalendarPage />} />
          <Route path="/relatorios" element={<ReportsPage />} />
          <Route path="/riscos" element={<RisksPage />} />
          <Route path="/documentos" element={<DocumentsPage />} />
          <Route path="/equipe" element={<TeamPage />} />
          <Route path="/configuracoes" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/painel" replace />} />
    </Routes>
  );
}
