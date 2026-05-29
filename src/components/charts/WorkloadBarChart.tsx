import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface WorkloadPoint {
  date: string;
  user_name: string;
  hours: number;
}

interface ChartEntry {
  date: string;
  [user: string]: string | number;
}

interface Props {
  data: WorkloadPoint[];
  height?: number;
}

export function WorkloadBarChart({ data, height = 200 }: Props) {
  if (!data.length) {
    return <div style={{ height, display: "grid", placeItems: "center", color: "var(--muted)", fontSize: 13 }}>Sem dados de carga no período</div>;
  }

  const users = [...new Set(data.map((d) => d.user_name))];
  const byDate = new Map<string, ChartEntry>();
  for (const p of data) {
    const fmtd = p.date.slice(5);
    if (!byDate.has(fmtd)) byDate.set(fmtd, { date: fmtd });
    const entry = byDate.get(fmtd)!;
    entry[p.user_name] = (Number(entry[p.user_name] ?? 0) + p.hours);
  }
  const chartData = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));

  const COLORS = ["var(--accent)", "var(--steel)", "var(--ok)", "var(--danger)", "var(--info)"];

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={chartData} margin={{ top: 4, right: 0, left: -16, bottom: 0 }}>
        <XAxis dataKey="date" tick={{ fill: "var(--muted)", fontSize: 11 }} />
        <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} />
        <Tooltip
          contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", fontSize: 12 }}
          labelStyle={{ color: "var(--text)" }}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: "var(--muted)" }} />
        {users.map((u, i) => (
          <Bar key={u} dataKey={u} stackId="a" fill={COLORS[i % COLORS.length]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
