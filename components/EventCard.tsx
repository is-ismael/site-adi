"use client";

import { DEPT_COLORS } from "@/lib/departments";
import type { EventItem } from "@/lib/types";

export default function EventCard({ event, onOpen }: { event: EventItem; onOpen: (e: EventItem) => void }) {
  const c = DEPT_COLORS[event.department];
  return (
    <button
      type="button"
      onClick={() => onOpen(event)}
      style={{ backgroundColor: c.bg, borderColor: c.border }}
      className="w-full min-w-0 cursor-pointer rounded border p-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
    >
      <span className="block truncate text-[10px] font-bold uppercase sm:text-[11px]">{event.department}</span>
      <span className="block truncate text-[10px] text-slate-500 sm:text-[11px]">{event.location}</span>
      <span className="line-clamp-3 break-words text-xs text-slate-800 sm:text-sm">{event.title}</span>
    </button>
  );
}
