"use client";

import { useEffect, useState } from "react";
import { listUpcomingEvents } from "@/lib/data";
import { addDaysISO, todayISO } from "@/lib/dates";
import { WEEKDAY_NAMES, type EventItem } from "@/lib/types";

/** Depois desse tempo do início, o culto de hoje deixa de ser anunciado. */
const DURACAO_MIN = 120;

function jaTerminou(ev: EventItem, hoje: string, agora: Date): boolean {
  if (ev.date !== hoje || !ev.time) return false;
  const [h, m] = ev.time.split(":").map(Number);
  return agora.getHours() * 60 + agora.getMinutes() > h * 60 + m + DURACAO_MIN;
}

/** "Hoje", "Amanhã" ou "Quinta, 24/12", com o horário ("às 19h30"). */
function quando(ev: EventItem, hoje: string): string {
  const [y, m, d] = ev.date.split("-").map(Number);
  const dia =
    ev.date === hoje
      ? "Hoje"
      : ev.date === addDaysISO(hoje, 1)
        ? "Amanhã"
        : `${WEEKDAY_NAMES[new Date(y, m - 1, d).getDay()]}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
  return ev.time ? `${dia} às ${ev.time.replace(":", "h").replace(/h00$/, "h")}` : dia;
}

/** Aviso com o próximo culto transmitido, conforme o calendário. Sem resultado, não mostra nada. */
export default function NextLive() {
  const [texto, setTexto] = useState("");

  useEffect(() => {
    let vivo = true;
    listUpcomingEvents(30)
      .then((eventos) => {
        const hoje = todayISO();
        const agora = new Date();
        const prox = eventos.find((e) => e.live && !jaTerminou(e, hoje, agora));
        if (vivo && prox) setTexto(quando(prox, hoje));
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  if (!texto) return null;

  return (
    <p className="mt-3 inline-flex items-center gap-2 rounded-[10px] border border-white/25 bg-white/10 px-3 py-2 text-left text-sm sm:text-base">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="#dc9b14" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </svg>
      <span>
        Próximo culto ao vivo: <strong>{texto}</strong>
      </span>
    </p>
  );
}
