export function nowIso(): string {
  return new Date().toISOString();
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = new Date(fromIso).getTime();
  const b = new Date(toIso).getTime();
  return Math.floor((b - a) / (1000 * 60 * 60 * 24));
}

export function isOverdue(dueDate: string | null | undefined, status: string): boolean {
  if (!dueDate) return false;
  if (status === "concluida" || status === "cancelada") return false;
  return new Date(dueDate).getTime() < Date.now();
}
