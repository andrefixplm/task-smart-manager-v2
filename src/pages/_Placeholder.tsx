export function Placeholder({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="card">
      <h2 style={{ marginBottom: 8 }}>{title}</h2>
      <p style={{ color: "var(--muted)" }}>{hint || "Conteúdo em construção."}</p>
    </div>
  );
}
