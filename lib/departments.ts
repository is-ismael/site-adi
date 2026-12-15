import type { Department } from "./types";

export const DEPARTMENTS: Department[] = ["UFADI", "UVADI", "UMADI", "UCADI", "CAMPO", "LOCAL"];

// Departamentos do filtro do calendário (LOCAL só aparece em "Todos").
export const FILTER_DEPARTMENTS: Department[] = ["UFADI", "UVADI", "UMADI", "UCADI", "CAMPO"];

export const DEPT_COLORS: Record<Department, { bg: string; border: string }> = {
  UMADI: { bg: "#DBEAFE", border: "#93C5FD" },
  UFADI: { bg: "#EDE9FE", border: "#C4B5FD" },
  UVADI: { bg: "#FFEDD5", border: "#FDBA74" },
  UCADI: { bg: "#FCE7F3", border: "#F9A8D4" },
  CAMPO: { bg: "#DCFCE7", border: "#86EFAC" },
  LOCAL: { bg: "#FEF9C3", border: "#FDE047" },
};
