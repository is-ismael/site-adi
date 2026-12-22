"use client";

import LiveIcon from "./LiveIcon";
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
    <details className="group mx-3 mt-3 lg:mx-0 lg:hidden">
      <summary className="flex min-h-11 w-full cursor-pointer list-none items-center justify-between gap-2 rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-base font-bold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] [&::-webkit-details-marker]:hidden">
        <span>
          Eventos de {monthName} ({events.length})
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-5 w-5 shrink-0 text-slate-700 transition-transform duration-200 ease-in-out motion-reduce:transition-none group-open:rotate-180"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </summary>
      <ul className="mt-3 flex flex-col gap-2">
        {events.map((ev) => {
          const c = DEPT_COLORS[ev.department];
          return (
            <li key={ev.id}>
              <button
                type="button"
                onClick={() => onOpen(ev)}
                style={{ backgroundColor: c.bg, borderColor: c.border, borderLeftColor: c.strong }}
                className={`flex min-h-11 w-full min-w-0 flex-col items-start gap-0.5 rounded-[10px] border border-l-8 p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${ev.state === "hidden" ? "border-dashed opacity-50" : ""}`}
              >
                <span className="flex items-center gap-1.5 text-sm font-bold text-slate-700">
                  {shortDateBR(ev.date)}
                  {ev.live && <LiveIcon className="h-3.5 w-3.5" />}
                </span>
                <span className="block break-words text-base font-bold text-slate-900">{ev.state === "hidden" && "(Oculto) "}{ev.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
