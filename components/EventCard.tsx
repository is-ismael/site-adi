"use client";

import { DEPT_COLORS } from "@/lib/departments";
import type { EventItem } from "@/lib/types";

// A cor do card já identifica o departamento; mostra só o nome (até 3 linhas).
export default function EventCard({ event, onOpen }: { event: EventItem; onOpen: (e: EventItem) => void }) {
  const c = DEPT_COLORS[event.department];
  return (
    <button
      type="button"
      onClick={() => onOpen(event)}
      style={{ backgroundColor: c.bg, borderColor: c.border }}
      className="min-h-0 w-full min-w-0 cursor-pointer rounded border px-0.5 py-0.5 text-left lg:px-1 lg:py-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
    >
      <span
        lang="pt-BR"
        className="line-clamp-3 block hyphens-auto [overflow-wrap:anywhere] text-[10px] font-bold leading-[1.15] text-slate-900 lg:text-xs lg:leading-tight lg:tracking-tight"
      >
        {event.title}
      </span>
    </button>
  );
}
