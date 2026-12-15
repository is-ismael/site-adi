"use client";

import { shortDateBR } from "@/lib/dates";
import { DEPT_COLORS } from "@/lib/departments";
import type { EventItem } from "@/lib/types";

// Lista de eventos do mês, só no celular/tablet (abaixo de 1024 px). Os eventos já vêm filtrados e ordenados.
export default function MonthEventList({
  monthName,
  events,
  onOpen,
}: {
  monthName: string;
  events: EventItem[];
  onOpen: (e: EventItem) => void;
}) {
  if (events.length === 0) return null;

  return (
    <div className="mx-3 mt-4 border-t border-slate-200 pt-3 lg:mx-0 lg:hidden">
      <h3 className="text-base font-bold text-slate-900">Eventos de {monthName}</h3>
      <ul className="mt-2 flex flex-col gap-2">
        {events.map((ev) => {
          const c = DEPT_COLORS[ev.department];
          return (
            <li key={ev.id}>
              <button
                type="button"
                onClick={() => onOpen(ev)}
                className="flex min-h-11 w-full min-w-0 flex-col items-start gap-1 rounded-[10px] border border-slate-200 bg-white p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
              >
                <span className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-700">
                  {shortDateBR(ev.date)}{ev.time && ` · ${ev.time}`}
                  <span
                    style={{ backgroundColor: c.bg, borderColor: c.border }}
                    className="rounded border px-1.5 text-xs font-bold uppercase text-slate-900"
                  >
                    {ev.department}
                  </span>
                </span>
                <span className="block break-words text-base font-bold text-slate-900">{ev.title}</span>
                <span className="block break-words text-sm text-slate-500">{ev.location}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
