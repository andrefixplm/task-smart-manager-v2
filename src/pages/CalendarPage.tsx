import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { tasksApi } from "../api/endpoints/tasks";
import { fmtDate, statusLabel, isOverdue } from "../lib/format";
import { ChevronLeft, ChevronRight } from "lucide-react";

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function firstDayOfWeek(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

export function CalendarPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const from = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const to = `${year}-${String(month + 1).padStart(2, "0")}-${String(daysInMonth(year, month)).padStart(2, "0")}`;

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks-calendar", from, to],
    queryFn: () => tasksApi.list({ search: undefined }),
  });

  const tasksByDay = new Map<string, typeof tasks[0][]>();
  for (const t of tasks) {
    if (!t.due_date) continue;
    if (t.due_date < from || t.due_date > to) continue;
    const day = t.due_date.slice(0, 10);
    if (!tasksByDay.has(day)) tasksByDay.set(day, []);
    tasksByDay.get(day)!.push(t);
  }

  const days = daysInMonth(year, month);
  const startWeekDay = firstDayOfWeek(year, month);
  const MONTHS_PT = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const DAYS_PT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

  function prev() { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); }
  function next() { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); }

  const cells: (number | null)[] = [...Array(startWeekDay).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26 }}>Calendário</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button className="btn btn-ghost" onClick={prev}><ChevronLeft size={16} /></button>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 600 }}>{MONTHS_PT[month]} {year}</span>
          <button className="btn btn-ghost" onClick={next}><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", borderBottom: "1px solid var(--line)" }}>
          {DAYS_PT.map((d) => (
            <div key={d} style={{ padding: "8px", textAlign: "center", fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>{d}</div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
          {cells.map((day, i) => {
            const key = day ? `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : null;
            const dayTasks = key ? (tasksByDay.get(key) ?? []) : [];
            const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
            return (
              <div key={i} style={{
                minHeight: 80, padding: 6,
                borderRight: "1px solid var(--line)",
                borderBottom: "1px solid var(--line)",
                background: isToday ? "var(--accent-soft)" : undefined,
              }}>
                {day && (
                  <>
                    <div style={{
                      fontSize: 12, fontWeight: isToday ? 700 : 400,
                      color: isToday ? "var(--accent)" : "var(--muted)",
                      marginBottom: 4,
                    }}>{day}</div>
                    {dayTasks.slice(0, 3).map((t) => (
                      <div key={t.id} style={{
                        fontSize: 10, padding: "2px 4px", borderRadius: 3, marginBottom: 2,
                        background: isOverdue(t.due_date, t.status) ? "rgba(216,90,74,0.2)" : "rgba(229,185,54,0.15)",
                        color: isOverdue(t.due_date, t.status) ? "var(--danger)" : "var(--text)",
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {t.title}
                      </div>
                    ))}
                    {dayTasks.length > 3 && (
                      <div style={{ fontSize: 10, color: "var(--muted)" }}>+{dayTasks.length - 3} mais</div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
