"use client";

import { DEPT_COLORS } from "@/lib/departments";
import type { EventItem } from "@/lib/types";

// A cor do card já identifica o departamento (o nome aparece só nos detalhes).
export default function EventCard({ event, onOpen }: { event: EventItem; onOpen: (e: EventItem) => void }) {
  const c = DEPT_COLORS[event.department];
  return (
    <button
      type="button"
      onClick={() => onOpen(event)}
      style={{ backgroundColor: c.bg, borderColor: c.border }}
      className="min-h-0 w-full min-w-0 cursor-pointer rounded border px-1 py-0.5 text-left lg:px-1.5 lg:py-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
    >
      {/* Celular: uma linha curta; detalhes completos na lista abaixo do mês. */}
      <span className="block truncate text-[10px] font-bold leading-tight text-slate-900 lg:hidden">{event.title}</span>
      <span className="line-clamp-3 hidden break-words text-sm font-bold leading-tight text-slate-900 lg:block">
        {event.title}
      </span>
      {event.location && (
        <span className="mt-0.5 hidden truncate text-[11px] leading-tight text-slate-600 lg:block">
          {event.location}
        </span>
      )}
    </button>
  );
}
