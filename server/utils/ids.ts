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
