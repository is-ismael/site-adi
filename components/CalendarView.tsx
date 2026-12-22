"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./AuthProvider";
import EventCard from "./EventCard";
import EventDetails from "./EventDetails";
import EventForm from "./EventForm";
import FilterChooser from "./FilterChooser";
import MonthEventList from "./MonthEventList";
import { friendlyError, listEventsByYear, listHiddenEvents } from "@/lib/data";
import { canManageDepartment } from "@/lib/permissions";
import { MONTHS, WEEKDAYS, currentMonthIndex, maxMonthIndex, monthCells, todayISO } from "@/lib/dates";
import { DEPT_COLORS, FILTER_DEPARTMENTS, deptLabel } from "@/lib/departments";
import type { EventDepartment, EventItem } from "@/lib/types";

type Filter = "Todos" | EventDepartment;

// "Sede" reúne os eventos do departamento e os marcados para aparecer nele.
// Um culto com a sigla no nome ("Culto da UMADI") também aparece no filtro do grupo; a cor não muda.
const inFilter = (ev: EventItem, f: Filter) =>
  f === "Todos" || ev.department === f || (f === "SEDE" && ev.sede) || (ev.title.startsWith("Culto") && ev.title.split(" ").includes(f));

const MIN_MONTH = 2026 * 12; // janeiro de 2026
const STEP = 4; // meses acrescentados a cada vez (par: mantém ímpares à esquerda no desktop)
const pad = (n: number) => String(n).padStart(2, "0");

export default function CalendarView() {
  const { profile } = useAuth();
  const [filter, setFilter] = useState<Filter>("Todos");
  const [choosing, setChoosing] = useState(false);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [hidden, setHidden] = useState<EventItem[]>([]);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);

  // Data local e janela de meses só no cliente (evita divergência com o HTML estático).
  const [today, setToday] = useState("");
  const [cur, setCur] = useState(0);
  const [max, setMax] = useState(0);
  const [range, setRange] = useState<{ start: number; end: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [offsets, setOffsets] = useState({ hdr: 0, bar: 0 });

  // Degradê da barra de filtros: lados com pílulas escondidas (celular).
  const [fade, setFade] = useState({ l: false, r: false });
  // Mês atual visível na tela? Se não, a direção ("up" ou "down") indica para onde voltar.
  const [atCurrent, setAtCurrent] = useState<{ visible: boolean; dir: "up" | "down" }>({ visible: true, dir: "down" });

  const barRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevHeight = useRef<number | null>(null);
  const positioned = useRef(false);

  useEffect(() => {
    const c = currentMonthIndex();
    const mx = maxMonthIndex();
    /* eslint-disable react-hooks/set-state-in-effect */
    setToday(todayISO());
    setCur(c);
    setMax(mx);
    // Início sempre num mês ímpar (índice par desde jan/2026), para alinhar as 2 colunas.
    const s = Math.max(MIN_MONTH, c - 2);
    setRange({ start: MIN_MONTH + Math.floor((s - MIN_MONTH) / 2) * 2, end: Math.min(mx, c + 3) });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // No celular, ao abrir o calendário, a pessoa escolhe o grupo (com tudo junto fica muita informação).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (window.matchMedia("(max-width: 767px), (pointer: coarse) and (max-height: 500px)").matches) setChoosing(true);
  }, []);

  function pick(f: Filter) {
    setFilter(f);
    setChoosing(false);
    // Volta ao começo do mês atual (as linhas mudam de altura) e deixa o botão escolhido à vista.
    requestAnimationFrame(() => {
      scrollToCurrent(false);
      const group = groupRef.current;
      const active = group?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!group || !active) return;
      const delta = active.getBoundingClientRect().left - group.getBoundingClientRect().left;
      group.scrollLeft += delta - (group.clientWidth - active.offsetWidth) / 2;
    });
  }

  const load = useCallback(async () => {
    setError("");
    try {
      const lastYear = Math.floor(maxMonthIndex() / 12);
      const years: number[] = [];
      for (let y = MIN_MONTH / 12; y <= lastYear; y++) years.push(y);
      const lists = await Promise.all(years.map((y) => listEventsByYear(y)));
      setEvents(lists.flat());
    } catch (e) {
      setError(friendlyError(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Quem gerencia vê também os ocultos, para poder mostrá-los de novo.
  const loadHidden = useCallback(async () => {
    if (!profile) return setHidden([]);
    try {
      setHidden((await listHiddenEvents()).filter((e) => canManageDepartment(profile, e.department)));
    } catch (e) {
      setError(friendlyError(e));
    }
  }, [profile]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadHidden();
  }, [loadHidden]);

  const reload = () => {
    void load();
    void loadHidden();
  };

  const all = useMemo(() => {
    const ids = new Set((events ?? []).map((e) => e.id));
    return [...(events ?? []), ...(profile ? hidden.filter((e) => !ids.has(e.id)) : [])];
  }, [events, hidden, profile]);

  // Alturas do cabeçalho do site e da barra de filtros (para os elementos fixos).
  useEffect(() => {
    function measure() {
      const hdr = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      const bar = barRef.current?.getBoundingClientRect().height ?? 0;
      setOffsets((o) => (o.hdr === hdr && o.bar === bar ? o : { hdr, bar }));
    }
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    const hdrEl = document.querySelector("header");
    if (ro) {
      if (hdrEl) ro.observe(hdrEl);
      if (barRef.current) ro.observe(barRef.current);
    }
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [range]);

  // Mostra o degradê só no lado em que há pílulas escondidas.
  const updateFade = useCallback(() => {
    const el = groupRef.current;
    if (!el) return;
    const l = el.scrollLeft > 0;
    const r = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setFade((f) => (f.l === l && f.r === r ? f : { l, r }));
  }, []);

  useEffect(() => {
    const el = groupRef.current;
    if (!el) return;
    updateFade();
    el.addEventListener("scroll", updateFade, { passive: true });
    window.addEventListener("resize", updateFade);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateFade) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", updateFade);
      window.removeEventListener("resize", updateFade);
      ro?.disconnect();
    };
  }, [updateFade]);

  const scrollToCurrent = useCallback(
    (smooth: boolean) => {
      const el = document.getElementById(`mes-${cur}`);
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "start", behavior: smooth && !reduce ? "smooth" : "auto" });
    },
    [cur],
  );

  // Posiciona no mês atual ao abrir; repete quando os eventos chegam (as linhas podem crescer).
  const done = events !== null || error !== "";
  useLayoutEffect(() => {
    if (!range || offsets.hdr === 0) return;
    if (!positioned.current || (done && !ready)) {
      positioned.current = true;
      scrollToCurrent(false);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (done) setReady(true);
  }, [range, offsets.hdr, done, ready, scrollToCurrent]);

  // Preserva a posição quando meses são acrescentados acima.
  useLayoutEffect(() => {
    if (prevHeight.current !== null) {
      const diff = document.documentElement.scrollHeight - prevHeight.current;
      if (diff !== 0) window.scrollBy(0, diff);
      prevHeight.current = null;
    }
  }, [range?.start]);

  // Sentinelas: acrescentam meses perto do topo ou do fim.
  useEffect(() => {
    if (!ready || !range || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          if (en.target === topRef.current && range.start > MIN_MONTH) {
            prevHeight.current = document.documentElement.scrollHeight;
            setRange((r) => (r ? { ...r, start: Math.max(MIN_MONTH, r.start - STEP) } : r));
          } else if (en.target === bottomRef.current && range.end < max) {
            setRange((r) => (r ? { ...r, end: Math.min(max, r.end + STEP) } : r));
          }
        }
      },
      { rootMargin: "500px 0px" },
    );
    if (topRef.current) io.observe(topRef.current);
    if (bottomRef.current) io.observe(bottomRef.current);
    return () => io.disconnect();
  }, [ready, range, max]);

  const byDay = useMemo(() => {
    const map: Record<string, EventItem[]> = {};
    for (const ev of all) {
      if (!inFilter(ev, filter)) continue;
      (map[ev.date] ??= []).push(ev);
    }
    for (const k of Object.keys(map)) map[k].sort((a, b) => a.time.localeCompare(b.time));
    return map;
  }, [all, filter]);

  // Eventos filtrados por mês ("AAAA-MM"), em ordem de data e horário (lista do celular).
  const byMonth = useMemo(() => {
    const map: Record<string, EventItem[]> = {};
    for (const ev of all) {
      if (!inFilter(ev, filter)) continue;
      (map[ev.date.slice(0, 7)] ??= []).push(ev);
    }
    for (const k of Object.keys(map)) map[k].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    return map;
  }, [all, filter]);

  const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
  const pillBase = `relative inline-flex min-h-[31px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-[0.8rem] after:absolute after:inset-x-0 after:-inset-y-1.5 sm:min-h-11 sm:gap-2 sm:px-4 sm:text-base sm:after:hidden sm:paisagem:min-h-9 font-bold text-slate-900 transition-shadow motion-reduce:transition-none ${focus}`;
  const stickyTop = offsets.hdr + offsets.bar;

  // Observa o mês atual abaixo das partes fixas (header + barra) para mudar o botão "Hoje".
  useEffect(() => {
    if (!range) return;
    const el = document.getElementById(`mes-${cur}`);
    if (!el) {
      // Mês atual fora da janela renderizada: a direção vem da posição na janela.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAtCurrent({ visible: false, dir: cur < range.start ? "up" : "down" });
      return;
    }
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          const top = en.rootBounds?.top ?? 0;
          const above = en.boundingClientRect.bottom <= top;
          setAtCurrent({ visible: en.isIntersecting, dir: above ? "up" : "down" });
        }
      },
      { rootMargin: `-${Math.round(stickyTop)}px 0px 0px 0px` },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [range, cur, stickyTop]);

  const months: number[] = [];
  if (range) for (let i = range.start; i <= range.end; i++) months.push(i);

  return (
    <div className="mx-auto w-full max-w-7xl pb-16">
      <div className="px-4 pt-8">
        <h1 className="text-3xl font-bold text-slate-900">Calendário de Eventos</h1>
        <p className="mt-1 text-base text-slate-600">
          Consulte os eventos por departamento e veja o que acontece em cada dia.
        </p>
      </div>

      <div
        ref={barRef}
        style={{ top: offsets.hdr }}
        className="sticky z-30 mt-4 border-b border-slate-200 bg-[#F8FAFC]/85 backdrop-blur-md"
      >
        <div className="flex items-center gap-2 px-4 py-2 paisagem:py-0.5">
          <div
            role="group"
            aria-label="Departamento"
            ref={groupRef}
            className={`flex min-w-0 flex-1 gap-1 overflow-x-auto px-0.5 py-1.5 sm:gap-2 sm:px-0 sm:py-1 sm:paisagem:py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              fade.l || fade.r ? "filter-fade" : ""
            } ${fade.l ? "fade-l" : ""} ${fade.r ? "fade-r" : ""}`}
          >
            <button
              type="button"
              aria-pressed={filter === "Todos"}
              onClick={() => setFilter("Todos")}
              className={`${pillBase} ${
                filter === "Todos" ? "border-[#2563EB] bg-[#2563EB] !text-white" : "border-slate-300 bg-white"
              }`}
            >
              Todos
            </button>
            {FILTER_DEPARTMENTS.map((d) => {
              const c = DEPT_COLORS[d];
              const active = filter === d;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(d)}
                  style={{
                    backgroundColor: c.bg,
                    borderColor: active ? c.strong : c.border,
                    boxShadow: active ? `0 0 0 2px ${c.strong}` : undefined,
                  }}
                  className={pillBase}
                >
                  <span aria-hidden="true" style={{ backgroundColor: c.strong }} className="h-[7px] w-[7px] rounded-full sm:h-2.5 sm:w-2.5" />
                  {deptLabel(d)}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            aria-label="Voltar para o mês atual"
            onClick={() => scrollToCurrent(true)}
            className={`min-h-11 paisagem:min-h-9 shrink-0 rounded-full border px-4 text-base font-bold transition-colors motion-reduce:transition-none ${focus} ${
              atCurrent.visible
                ? "border-[#2563EB] bg-white text-[#2563EB]"
                : "hoje-away border-[#DC2626] bg-[#DC2626] text-white"
            }`}
          >
            {atCurrent.visible ? "Hoje" : atCurrent.dir === "up" ? "↑ Hoje" : "↓ Hoje"}
          </button>
          {profile && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className={`hidden min-h-11 shrink-0 rounded-[10px] bg-[#2563EB] px-4 text-base font-bold text-white sm:block ${focus}`}
            >
              + Adicionar evento
            </button>
          )}
        </div>
      </div>

      {profile && (
        <div className="px-4 pt-3 sm:hidden">
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className={`min-h-11 rounded-[10px] bg-[#2563EB] px-4 text-base font-bold text-white ${focus}`}
          >
            + Adicionar evento
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mx-4 mt-6 rounded-[10px] bg-red-50 p-3 font-bold text-red-700">
          {error}{" "}
          <button type="button" onClick={() => void load()} className="underline">
            Tentar de novo
          </button>
        </p>
      )}
      {!events && !error && <p className="px-4 pt-6 text-slate-600">Carregando eventos...</p>}

      {range && (
        <div style={{ overflowAnchor: "none" }}>
          <div ref={topRef} aria-hidden="true" className="h-px" />
          <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-6 lg:px-4">
          {months.map((idx) => {
            const y = Math.floor(idx / 12);
            const m = idx % 12;
            const key = `${y}-${pad(m + 1)}`;
            const name = MONTHS[m];
            return (
              <section
                key={idx}
                id={`mes-${idx}`}
                style={{ scrollMarginTop: stickyTop }}
                className="mt-6 min-w-0 border-slate-200 max-lg:border-b max-lg:pb-4"
              >
                <h2
                  style={{ top: stickyTop }}
                  className="sticky paisagem:static z-20 border-b lg:static lg:px-0 border-slate-200 bg-[#F8FAFC]/90 px-4 py-2 text-xl font-bold text-slate-900 backdrop-blur-sm"
                >
                  {name} de {y}
                </h2>
                <div className="grid grid-cols-7 border-l border-slate-200 bg-white lg:rounded-b-2xl">
                  {WEEKDAYS.map((w) => (
                    <div
                      key={w}
                      className="border-b border-r border-slate-200 bg-slate-50 py-1 text-center text-xs font-bold text-slate-500 sm:text-sm"
                    >
                      {w}
                    </div>
                  ))}
                  {monthCells(y, m).map((day, i) => {
                    if (day === null)
                      return <div key={i} className="min-h-14 border-b border-r border-slate-200 bg-slate-50 lg:min-h-28" />;
                    const iso = `${key}-${pad(day)}`;
                    const isToday = iso === today;
                    return (
                      <div
                        key={i}
                        aria-current={isToday ? "date" : undefined}
                        className={`min-h-14 min-w-0 overflow-hidden border-b border-r p-1 lg:min-h-28 lg:p-1 ${
                          isToday
                            ? "relative border-slate-200 bg-blue-50 shadow-[inset_0_0_0_2px_#2563EB]"
                            : "border-slate-200"
                        }`}
                      >
                        <div
                          className={
                            isToday
                              ? "flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white sm:text-sm"
                              : "flex h-6 w-6 items-center justify-center text-xs font-bold text-slate-800 sm:text-sm"
                          }
                        >
                          {day}
                        </div>
                        <div className="mt-0.5 flex flex-col gap-0.5 lg:mt-1 lg:gap-1">
                          {(byDay[iso] ?? []).map((ev) => (
                            <EventCard key={ev.id} event={ev} onOpen={setSelected} />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <MonthEventList monthName={name} events={byMonth[key] ?? []} onOpen={setSelected} />
              </section>
            );
          })}
          </div>
          <div ref={bottomRef} aria-hidden="true" className="h-px" />
        </div>
      )}

      <FilterChooser open={choosing} onPick={pick} onClose={() => setChoosing(false)} />

      <EventDetails
        event={selected}
        onClose={() => setSelected(null)}
        onEdit={(ev) => {
          setSelected(null);
          setEditing(ev);
          setFormOpen(true);
        }}
        onChanged={() => {
          setSelected(null);
          reload();
        }}
      />
      <EventForm
        open={formOpen}
        event={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          reload();
        }}
      />
    </div>
  );
}
