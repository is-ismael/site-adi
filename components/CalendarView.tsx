"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./AuthProvider";
import EventCard from "./EventCard";
import EventDetails from "./EventDetails";
import EventForm from "./EventForm";
import MonthEventList from "./MonthEventList";
import { friendlyError, listEventsByYear } from "@/lib/data";
import { MONTHS, WEEKDAYS, currentYear, monthCells } from "@/lib/dates";
import { FILTER_DEPARTMENTS } from "@/lib/departments";
import type { Department, EventItem } from "@/lib/types";

type Filter = "Todos" | Department;

export default function CalendarView() {
  const { profile } = useAuth();
  const [year, setYear] = useState<number>(currentYear());
  const [yearText, setYearText] = useState<string>(String(currentYear()));
  const [filter, setFilter] = useState<Filter>("Todos");
  const [cache, setCache] = useState<Record<number, EventItem[]>>({});
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const cacheRef = useRef(cache);
  cacheRef.current = cache;

  const load = useCallback(async (y: number, force = false) => {
    if (!force && cacheRef.current[y]) return;
    setError("");
    try {
      const items = await listEventsByYear(y);
      setCache((c) => ({ ...c, [y]: items }));
    } catch (e) {
      setError(friendlyError(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(year);
  }, [year, load]);

  const events = cache[year];

  const byDay = useMemo(() => {
    const map: Record<string, EventItem[]> = {};
    for (const ev of events ?? []) {
      if (filter !== "Todos" && ev.department !== filter) continue;
      (map[ev.date] ??= []).push(ev);
    }
    for (const k of Object.keys(map)) map[k].sort((a, b) => a.time.localeCompare(b.time));
    return map;
  }, [events, filter]);

  // Eventos filtrados de cada mês (0 = janeiro), em ordem de data e horário (lista do celular).
  const byMonth = useMemo(() => {
    const lists: EventItem[][] = Array.from({ length: 12 }, () => []);
    for (const ev of events ?? []) {
      if (filter !== "Todos" && ev.department !== filter) continue;
      lists[Number(ev.date.slice(5, 7)) - 1].push(ev);
    }
    for (const l of lists) l.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    return lists;
  }, [events, filter]);

  function onYearChange(text: string) {
    setYearText(text);
    const n = Number(text);
    if (text.trim() !== "" && Number.isInteger(n) && n >= 2020 && n <= 2100) setYear(n);
  }

  async function afterChange(years: (number | null)[]) {
    const set = new Set(years.filter((y): y is number => y !== null));
    setCache((c) => {
      const next = { ...c };
      set.forEach((y) => delete next[y]);
      return next;
    });
    cacheRef.current = Object.fromEntries(Object.entries(cacheRef.current).filter(([k]) => !set.has(Number(k))));
    await load(year, true);
  }

  const pill = (active: boolean) =>
    `min-h-11 rounded-full border px-4 text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
      active ? "border-[#2563EB] bg-[#2563EB] text-white" : "border-slate-200 bg-white text-slate-800"
    }`;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8">
      <h1 className="text-3xl font-bold text-slate-900">Calendário de Eventos</h1>
      <p className="mt-1 text-base text-slate-600">
        Consulte os eventos por departamento e veja o que acontece em cada dia.
      </p>

      <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
        <h2 className="text-lg font-bold text-slate-900">Filtrar por Ano &amp; Departamento</h2>
        <div className="mt-3 flex flex-col gap-4">
          <div>
            <label htmlFor="cal-ano" className="mb-1 block text-sm font-bold text-slate-700">Ano</label>
            <input
              id="cal-ano"
              type="number"
              min={2020}
              max={2100}
              value={yearText}
              onChange={(e) => onYearChange(e.target.value)}
              className="min-h-11 w-32 rounded-[10px] border border-slate-300 bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
              aria-describedby="cal-ano-ajuda"
            />
            <p id="cal-ano-ajuda" className="mt-1 text-sm text-slate-500">2020 a 2100</p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Departamento">
            {(["Todos", ...FILTER_DEPARTMENTS] as Filter[]).map((d) => (
              <button key={d} type="button" aria-pressed={filter === d} onClick={() => setFilter(d)} className={pill(filter === d)}>
                {d}
              </button>
            ))}
          </div>
          {profile && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
                className="min-h-11 rounded-[10px] bg-[#2563EB] px-4 text-base font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                + Adicionar evento
              </button>
            </div>
          )}
        </div>
      </section>

      {error && (
        <p role="alert" className="mt-6 rounded-[10px] bg-red-50 p-3 font-bold text-red-700">
          {error}{" "}
          <button type="button" onClick={() => void load(year, true)} className="underline">
            Tentar de novo
          </button>
        </p>
      )}
      {!events && !error && <p className="mt-6 text-slate-600">Carregando eventos...</p>}

      {events && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-6">
          {MONTHS.map((name, m) => (
            <section
              key={name}
              className="min-w-0 max-lg:-mx-3 max-lg:border-0 max-lg:border-t max-lg:border-slate-200 max-lg:pt-4 max-lg:first:border-t-0 max-lg:first:pt-0 lg:rounded-2xl lg:border lg:border-[#E2E8F0] lg:bg-white lg:p-4"
            >
              <h2 className="mb-3 text-lg font-bold text-slate-900 max-lg:px-3">
                {name} {year}
              </h2>
              <div className="grid grid-cols-7 gap-0.5 lg:gap-1">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="text-center text-xs font-bold text-slate-500 sm:text-sm">
                    {w}
                  </div>
                ))}
                {monthCells(year, m).map((day, i) => {
                  if (day === null)
                    return <div key={i} className="min-h-12 rounded-md border border-dashed border-slate-200 bg-slate-50 lg:rounded" />;
                  const iso = `${year}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                  return (
                    <div key={i} className="min-h-12 min-w-0 overflow-hidden rounded-md border border-slate-200 p-1 lg:rounded">
                      <div className="text-xs font-bold text-slate-800 sm:text-sm">{day}</div>
                      <div className="mt-1 flex flex-col gap-1">
                        {(byDay[iso] ?? []).map((ev) => (
                          <EventCard key={ev.id} event={ev} onOpen={setSelected} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <MonthEventList monthName={name} events={byMonth[m]} onOpen={setSelected} />
            </section>
          ))}
        </div>
      )}

      <EventDetails
        event={selected}
        onClose={() => setSelected(null)}
        onEdit={(ev) => {
          setSelected(null);
          setEditing(ev);
          setFormOpen(true);
        }}
        onDeleted={(ev) => {
          setSelected(null);
          void afterChange([Number(ev.date.slice(0, 4))]);
        }}
      />
      <EventForm
        open={formOpen}
        event={editing}
        onClose={() => setFormOpen(false)}
        onSaved={(oldY, newY) => {
          setFormOpen(false);
          void afterChange([oldY, newY]);
        }}
      />
    </div>
  );
}
