"use client";

import LiveIcon from "./LiveIcon";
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
      className={`min-h-0 w-full min-w-0 cursor-pointer rounded border px-0.5 py-0.5 text-left lg:px-1 lg:py-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${event.state === "hidden" ? "border-dashed opacity-50" : ""}`}
    >
      <span
        lang="pt-BR"
        className="line-clamp-3 hyphens-auto [overflow-wrap:anywhere] text-[10px] font-bold leading-[1.15] text-slate-900 lg:text-xs lg:leading-tight lg:tracking-tight"
      >
        {event.live && <LiveIcon className="mr-0.5 inline-block h-2.5 w-2.5 align-[-1px] lg:h-3 lg:w-3" />}
        {event.state === "hidden" && "(Oculto) "}
        {event.title}
      </span>
    </button>
  );
}
