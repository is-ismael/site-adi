/** O acesso vale 12 horas a partir do momento em que a senha foi digitada (RN19). */
export const SESSION_MS = 12 * 60 * 60 * 1000;

export const EMAIL_KEY = "adi-email"; // último e-mail usado, para já vir preenchido
export const EXPIRED_KEY = "adi-sessao-expirada";

/** Quanto falta (ms) para o acesso vencer; 0 ou menos = venceu. authTime vem do token do Firebase. */
export function sessionRemaining(authTime: string, now: number = Date.now()): number {
  const t = Date.parse(authTime);
  return Number.isNaN(t) ? SESSION_MS : t + SESSION_MS - now;
}

// localStorage pode estar bloqueado (modo privado): nesse caso, só não lembra.
export function readStored(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function writeStored(key: string, value: string): void {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // sem localStorage
  }
}
