import { PieChart, Pie, Cell } from "recharts";

interface GaugeProps {
  value: number; // 0–100
  size?: number;
  label?: string;
}

function gaugeColor(v: number): string {
  if (v >= 80) return "var(--ok)";
  if (v >= 50) return "var(--warn)";
  return "var(--danger)";
}

export function Gauge({ value, size = 120, label }: GaugeProps) {
  const clamp = Math.max(0, Math.min(100, value));
  const data = [{ v: clamp }, { v: 100 - clamp }];
  const color = gaugeColor(clamp);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <div style={{ position: "relative", width: size, height: size / 2 + 8 }}>
        <PieChart width={size} height={size / 2 + 8}>
          <Pie
            data={data}
            cx={size / 2 - 1}
            cy={size / 2}
            startAngle={180}
            endAngle={0}
            innerRadius={size * 0.35}
            outerRadius={size * 0.5}
            paddingAngle={2}
            dataKey="v"
          >
            <Cell fill={color} />
            <Cell fill="var(--line)" />
          </Pie>
        </PieChart>
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
            textAlign: "center",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: size * 0.22,
              color,
            }}
          >
            {clamp}%
          </span>
        </div>
      </div>
      {label && (
        <span style={{ fontSize: 12, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          {label}
        </span>
      )}
    </div>
  );
}
