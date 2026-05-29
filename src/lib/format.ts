export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function fmtRelative(iso: string | null | undefined): string {
  if (!iso) return "—";
  const ms = Date.now() - new Date(iso).getTime();
  const h = ms / 3_600_000;
  if (h < 1) return "há menos de 1h";
  if (h < 24) return `há ${Math.floor(h)}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "há 1 dia";
  if (d < 30) return `há ${d} dias`;
  const m = Math.floor(d / 30);
  return `há ${m} ${m === 1 ? "mês" : "meses"}`;
}

export function fmtCurrency(val: number | null | undefined): string {
  if (val == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
}

export function fmtPercent(val: number | null | undefined): string {
  if (val == null) return "—";
  return `${val}%`;
}

export function isOverdue(dueDate: string | null | undefined, status: string): boolean {
  if (!dueDate) return false;
  if (status === "concluida" || status === "cancelada") return false;
  return new Date(dueDate).getTime() < Date.now();
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    nao_iniciada: "Não iniciada",
    levantamento: "Levantamento",
    em_desenvolvimento: "Em desenvolvimento",
    concluida: "Concluída",
    cancelada: "Cancelada",
  };
  return map[status] ?? status;
}

export function roleLabel(role: string): string {
  const map: Record<string, string> = {
    admin: "Administrador",
    manager: "Gerente",
    member: "Membro",
    viewer: "Leitor",
  };
  return map[role] ?? role;
}

export function priorityLabel(p: string): string {
  const map: Record<string, string> = {
    baixo: "Baixo",
    medio: "Médio",
    alto: "Alto",
    critico: "Crítico",
  };
  return map[p] ?? p;
}

export function projectStatusLabel(s: string): string {
  const map: Record<string, string> = {
    ativo: "Ativo",
    pausado: "Pausado",
    concluido: "Concluído",
    cancelado: "Cancelado",
  };
  return map[s] ?? s;
}
