export const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function currentYear(): number {
  return new Date().getFullYear();
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Hoje como texto "AAAA-MM-DD" (data local). */
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export { WEEKDAY_NAMES } from "./types";

/** Soma n dias a "AAAA-MM-DD" usando só números. */
export function addDaysISO(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const x = new Date(y, m - 1, d + n);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

/** "AAAA-MM-DD" -> "Sáb, 20/12". */
export function shortDateBR(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${wd}, ${pad(d)}/${pad(m)}`;
}

/** "AAAA-MM-DD" -> "dd/mm/aaaa", sem usar Date. */
export function formatDateBR(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Índice absoluto do mês: ano * 12 + mês (0 = janeiro). */
export function monthIndex(year: number, month: number): number {
  return year * 12 + month;
}

/** Mês atual (data local) como índice absoluto. */
export function currentMonthIndex(): number {
  const d = new Date();
  return monthIndex(d.getFullYear(), d.getMonth());
}

/** Último mês exibido: mês de (hoje + 1 ano), pela data local. */
export function maxMonthIndex(): number {
  return currentMonthIndex() + 12;
}

/** Células da grade do mês: null = vazia. Tamanho múltiplo de 7. */
export function monthCells(year: number, monthIndex: number): (number | null)[] {
  const first = new Date(year, monthIndex, 1).getDay();
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < first; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
