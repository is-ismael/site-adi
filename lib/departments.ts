import type { Department } from "./types";

export const DEPARTMENTS: Department[] = ["UFADI", "UVADI", "UMADI", "UCADI", "GERAL", "LOCAL"];

// Departamentos do filtro do calendário (LOCAL só aparecem em "Todos").
export const FILTER_DEPARTMENTS: Department[] = ["UFADI", "UVADI", "UMADI", "UCADI", "GERAL"];

// bg/border: tons pastel (cards); strong: cor forte (bolinha e pílula ativa).
export const DEPT_COLORS: Record<Department, { bg: string; border: string; strong: string }> = {
  UMADI: { bg: "#DBEAFE", border: "#93C5FD", strong: "#2563EB" },
  UFADI: { bg: "#FCE7F3", border: "#F9A8D4", strong: "#DB2777" },
  UVADI: { bg: "#FFEDD5", border: "#FDBA74", strong: "#EA580C" },
  UCADI: { bg: "#EDE9FE", border: "#C4B5FD", strong: "#7C3AED" },
  GERAL: { bg: "#DCFCE7", border: "#86EFAC", strong: "#16A34A" },
  LOCAL: { bg: "#FEF9C3", border: "#FDE047", strong: "#CA8A04" },
};

// Rótulo exibido ao usuário: "Geral" para GERAL; os demais mostram a própria sigla.
export function deptLabel(d: Department): string {
  return d === "GERAL" ? "Geral" : d;
}
