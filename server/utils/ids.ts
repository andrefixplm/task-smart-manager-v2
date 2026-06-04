import { customAlphabet } from "nanoid";

const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz";
const nano = customAlphabet(alphabet, 14);

export function newId(prefix = ""): string {
  return prefix ? `${prefix}_${nano()}` : nano();
}

export function newTaskCode(projectCode: string, sequence: number): string {
  const year = new Date().getFullYear();
  return `${projectCode}-${year}-T${String(sequence).padStart(3, "0")}`;
}

export function parseTaskCodeSequence(code: string): number {
  // Find the last '-T' pattern to reliably extract the sequence number
  // Examples: PRJ-DCTA-001-2026-T001 → 1, ERP-2025-T045 → 45
  const lastDashT = code.lastIndexOf('-T');
  if (lastDashT === -1) return 0;
  const numStr = code.slice(lastDashT + 2);
  const seq = parseInt(numStr, 10);
  return isNaN(seq) ? 0 : seq;
}
