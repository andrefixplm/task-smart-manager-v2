import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { analyticsApi } from "../api/endpoints/analytics";
import { projectsApi } from "../api/endpoints/projects";
import { WorkloadBarChart } from "../components/charts/WorkloadBarChart";
import { Gauge } from "../components/charts/Gauge";
import { fmtDate, projectStatusLabel } from "../lib/format";
import { useAuthStore } from "../stores/useAuthStore";
import { AlertTriangle, CheckCircle, Activity, XCircle } from "lucide-react";

function StatCard({ label, value, color, Icon, onClick }: { label: string; value: number; color: string; Icon: React.FC<any>; onClick?: () => void }) {
  return (
    <div className="card" style={{ display: "flex", alignItems: "center", gap: 14, cursor: onClick ? "pointer" : "default", transition: "background 0.15s" }} onClick={onClick} title={onClick ? `Filtrar: ${label}` : undefined}>
      <div style={{ width: 40, height: 40, borderRadius: "var(--radius)", background: color + "22", display: "grid", placeItems: "center" }}>
        <Icon size={20} style={{ color }} />
      </div>
      <div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700 }}>{value}</div>
        <div style={{ fontSize: 12, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const { data: stats } = useQuery({ queryKey: ["analytics-dashboard"], queryFn: analyticsApi.dashboard });
  const { data: projects = [] } = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });

  const today = new Date().toISOString().slice(0, 10);
  const thirtyAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const { data: workload = [] } = useQuery({
    queryKey: ["workload-global"],
    queryFn: () => analyticsApi.workload({ from: thirtyAgo, to: today }),
  });

  return (
    <div>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26, marginBottom: 4 }}>Painel</h1>
      <p style={{ color: "var(--muted)", marginBottom: 20 }}>Olá, {user?.name}. Visão geral de todos os projetos.</p>

      {/* Métricas globais */}
      {stats && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 12, marginBottom: 24 }}>
          <StatCard label="Total tarefas" value={stats.total} color="var(--steel)" Icon={Activity} onClick={() => navigate("/tarefas")} />
          <StatCard label="Em andamento" value={stats.active} color="var(--accent)" Icon={Activity} onClick={() => navigate("/tarefas?status=em_desenvolvimento")} />
          <StatCard label="Atrasadas" value={stats.overdue} color="var(--danger)" Icon={AlertTriangle} onClick={() => navigate("/tarefas?overdue=true")} />
          <StatCard label="Concluídas" value={stats.completed} color="var(--ok)" Icon={CheckCircle} onClick={() => navigate("/tarefas?status=concluida")} />
          <StatCard label="Canceladas" value={stats.cancelled} color="var(--muted)" Icon={XCircle} onClick={() => navigate("/tarefas?status=cancelada")} />
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 20, alignItems: "start" }}>
        {/* Projetos */}
        <div>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 18, marginBottom: 12 }}>Projetos ativos</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {projects.filter((p) => p.status === "ativo").map((p) => (
              <div key={p.id} className="card" style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 16 }}
                onClick={() => navigate(`/projetos/${p.id}`)}>
                <Gauge value={p.health_percent} size={56} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{p.code} · {fmtDate(p.due_date)}</div>
                </div>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>{projectStatusLabel(p.status)}</span>
              </div>
            ))}
            {projects.filter((p) => p.status === "ativo").length === 0 && (
              <p style={{ color: "var(--muted)", fontSize: 13 }}>Nenhum projeto ativo.</p>
            )}
          </div>
        </div>

        {/* Carga semanal */}
        <div className="card">
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 16, marginBottom: 14 }}>Carga (30 dias)</h2>
          <WorkloadBarChart data={workload} height={180} />
        </div>
      </div>
    </div>
  );
}
