import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  Calendar,
  BarChart3,
  AlertTriangle,
  FileText,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  Search,
  Bell,
  HelpCircle,
  LogOut,
} from "lucide-react";
import { useUIStore } from "../stores/useUIStore";
import { useAuthStore } from "../stores/useAuthStore";

const NAV = [
  { to: "/painel",        label: "Painel",        Icon: LayoutDashboard },
  { to: "/projetos",      label: "Projetos",      Icon: FolderKanban },
  { to: "/tarefas",       label: "Tarefas",       Icon: ListTodo },
  { to: "/calendario",    label: "Calendário",    Icon: Calendar },
  { to: "/relatorios",    label: "Relatórios",    Icon: BarChart3 },
  { to: "/riscos",        label: "Riscos",        Icon: AlertTriangle },
  { to: "/documentos",    label: "Documentos",    Icon: FileText },
  { to: "/equipe",        label: "Equipe",        Icon: Users },
  { to: "/configuracoes", label: "Configurações", Icon: Settings },
];

export function AppShell() {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const initials = (user?.name || "?")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className={`app-shell${sidebarCollapsed ? " collapsed" : ""}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src="/logo-smartplm.png" alt="SmartPLM" className="sidebar-logo" />
          {!sidebarCollapsed && (
            <div className="sidebar-brand-text">
              Task Smart
              <small>Manager v2</small>
            </div>
          )}
        </div>
        <nav className="sidebar-nav">
          {NAV.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
              title={sidebarCollapsed ? label : undefined}
            >
              <Icon size={18} />
              {!sidebarCollapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>
        <button className="sidebar-collapse" onClick={toggleSidebar} title="Recolher">
          {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {!sidebarCollapsed && <span>Recolher</span>}
        </button>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-search">
            <Search size={16} />
            <input placeholder="Buscar tarefas, projetos, responsáveis…" />
          </div>
          <button className="btn btn-ghost" title="Notificações"><Bell size={18} /></button>
          <button className="btn btn-ghost" title="Ajuda"><HelpCircle size={18} /></button>
          <div className="topbar-user" onClick={handleLogout} title="Sair">
            <div className="avatar">{initials}</div>
            <div className="topbar-user-info">
              <strong>{user?.name}</strong>
              <small>{user?.role}</small>
            </div>
            <LogOut size={14} />
          </div>
        </header>
        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
