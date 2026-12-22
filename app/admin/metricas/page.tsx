"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AdminGuard from "@/components/AdminGuard";
import { friendlyError, listStatsSince } from "@/lib/data";
import { addDaysISO, todayISO } from "@/lib/dates";
import type { DailyStats } from "@/lib/types";

const PAGES: Record<string, string> = {
  inicio: "Início",
  calendario: "Calendário",
  congregacoes: "Congregações",
  pedidos: "Pedidos de oração",
  ofertas: "Dízimos e ofertas",
  login: "Login",
  painel: "Painel",
  outras: "Outras",
};
const SOURCES: Record<string, string> = {
  direto: "Direto",
  instagram: "Instagram",
  facebook: "Facebook",
  google: "Google",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
  outros: "Outros",
};
const DEVICES: Record<string, string> = { celular: "Celular", computador: "Computador" };

function dm(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

function Table({ title, names, field, rows }: {
  title: string;
  names: Record<string, string>;
  field: "pages" | "sources" | "devices";
  rows: DailyStats[];
}) {
  const items = Object.keys(names)
    .map((k) => ({ k, n: rows.reduce((s, r) => s + (r[field]?.[k] ?? 0), 0) }))
    .sort((a, b) => b.n - a.n);
  const total = items.reduce((s, i) => s + i.n, 0);
  return (
    <section className="card p-4">
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {items.map((i) => {
          const pct = total ? (i.n / total) * 100 : 0;
          return (
            <li key={i.k} className="relative overflow-hidden rounded px-2 py-1">
              <div
                aria-hidden
                className="absolute inset-y-0 left-0 opacity-15"
                style={{ width: `${pct}%`, background: "var(--brand-blue)" }}
              />
              <div className="relative flex justify-between gap-2">
                <span>{names[i.k]}</span>
                <span className="font-semibold">{i.n} ({Math.round(pct)}%)</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function plural(n: number): string {
  return `${n} ${n === 1 ? "acesso" : "acessos"}`;
}

function range(h: number): string {
  return `${h}h–${(h + 1) % 24}h`;
}

function HoursChart({ rows }: { rows: DailyStats[] }) {
  const [active, setActive] = useState<number | null>(null);
  // O SVG usa a largura real do quadro (1 unidade = 1 px), para o texto não crescer com a tela.
  const boxRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(480);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(280, Math.round(el.clientWidth))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const totals = useMemo(
    () => Array.from({ length: 24 }, (_, h) => {
      const k = String(h).padStart(2, "0");
      return rows.reduce((s, r) => s + (r.hours?.[k] ?? 0), 0);
    }),
    [rows],
  );
  const total = totals.reduce((s, n) => s + n, 0);
  const peak = totals.indexOf(Math.max(...totals));

  const H = 220;
  const L = 40;
  const R = 6;
  const T = 14;
  const B = 24;
  const pw = W - L - R;
  const ph = H - T - B;
  const slot = pw / 24;
  const bw = slot - 2;

  const peakN = totals[peak];
  let step = 1;
  for (let p = 1; Math.ceil(peakN / step) > 4; p *= 10) {
    step = [1, 2, 5, 10].map((m) => m * p).find((s) => Math.ceil(peakN / s) <= 4) ?? 10 * p;
  }
  const top = Math.max(step, Math.ceil(peakN / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  const y = (v: number) => T + ph - (v / top) * ph;

  const label = total
    ? `Acessos por hora do dia. Horário de mais acessos: ${range(peak)} (${plural(peakN)}). Total no período: ${plural(total)}.`
    : "Acessos por hora do dia. Sem dados no período.";

  return (
    <section className="card mt-6 p-4">
      <h2 className="text-xl font-bold">Acessos por hora do dia</h2>
      <p className="text-sm text-slate-500">Soma do período, horário de Brasília</p>
      {total === 0 ? (
        <p className="mt-4">
          Ainda não há dados por hora neste período. A contagem por hora começou em{" "}
          15/12/2026.
        </p>
      ) : (
        <>
          <p className="mt-3 font-semibold text-slate-700">
            Horário de mais acessos: {range(peak)} ({plural(peakN)})
          </p>
          <div ref={boxRef} className="mt-2 w-full">
          <svg
            role="img"
            width={W}
            height={H}
            aria-label={label}
            viewBox={`0 0 ${W} ${H}`}
            className="block"
            onMouseLeave={() => setActive(null)}
          >
            {ticks.map((v) => (
              <g key={v}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeWidth={1} />
                <text x={L - 4} y={y(v) + 3} textAnchor="end" fontSize={12} fill="#64748b">{v}</text>
              </g>
            ))}
            {totals.map((n, h) => {
              const x = L + h * slot + 1;
              const bh = (n / top) * ph;
              const r = Math.min(4, bw / 2, bh);
              const by = T + ph - bh;
              return (
                <g key={h}>
                  {n > 0 && (
                    <path
                      d={`M${x} ${T + ph}V${by + r}Q${x} ${by} ${x + r} ${by}H${x + bw - r}Q${x + bw} ${by} ${x + bw} ${by + r}V${T + ph}Z`}
                      fill="#2563EB"
                    />
                  )}
                  {h % 3 === 0 && (
                    <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize={12} fill="#64748b">{h}h</text>
                  )}
                </g>
              );
            })}
            {totals.map((n, h) => (
              <rect
                key={h}
                x={L + h * slot}
                y={T}
                width={slot}
                height={ph}
                fill={active === h ? "#94a3b8" : "transparent"}
                fillOpacity={active === h ? 0.15 : 1}
                tabIndex={0}
                aria-label={`${range(h)}: ${plural(n)}`}
                onMouseEnter={() => setActive(h)}
                onClick={() => setActive(h)}
                onFocus={() => setActive(h)}
                onBlur={() => setActive(null)}
                style={{ outline: "none" }}
              />
            ))}
            {active !== null && (() => {
              const text = `${range(active)}: ${plural(totals[active])}`;
              const tw = text.length * 7 + 16;
              const cx = L + active * slot + slot / 2;
              const tx = Math.min(Math.max(cx - tw / 2, L), W - R - tw);
              const ty = Math.max(0, y(totals[active]) - 30);
              return (
                <g pointerEvents="none">
                  <rect x={tx} y={ty} width={tw} height={24} rx={4} fill="#0f172a" />
                  <text x={tx + tw / 2} y={ty + 16} textAnchor="middle" fontSize={13} fill="#f8fafc">{text}</text>
                </g>
              );
            })()}
          </svg>
          </div>
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold">Ver tabela</summary>
            <table className="mt-2 w-full max-w-sm text-left text-sm">
              <thead>
                <tr><th className="py-1">Hora</th><th className="py-1">Acessos</th></tr>
              </thead>
              <tbody>
                {totals.map((n, h) => (
                  <tr key={h} className="border-t"><td className="py-1">{range(h)}</td><td className="py-1">{n}</td></tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}

function Metrics() {
  const [days, setDays] = useState(30);
  const [rows, setRows] = useState<DailyStats[] | null>(null);
  const [err, setErr] = useState("");
  const from = useMemo(() => addDaysISO(todayISO(), -(days - 1)), [days]);

  useEffect(() => {
    let alive = true;
    setRows(null);
    setErr("");
    listStatsSince(from)
      .then((r) => alive && setRows(r))
      .catch((e) => alive && setErr(friendlyError(e)));
    return () => {
      alive = false;
    };
  }, [from]);

  const series = useMemo(() => {
    const map = new Map((rows ?? []).map((r) => [r.date, r.views]));
    return Array.from({ length: days }, (_, i) => {
      const d = addDaysISO(from, i);
      return { d, n: map.get(d) ?? 0 };
    });
  }, [rows, from, days]);

  const views = (rows ?? []).reduce((s, r) => s + r.views, 0);
  const visitors = (rows ?? []).reduce((s, r) => s + r.visitors, 0);
  const max = Math.max(1, ...series.map((s) => s.n));
  const every = days <= 7 ? 1 : days <= 30 ? 5 : 10;

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <Link href="/admin" className="underline">&larr; Painel</Link>
      <h1 className="mt-2 text-3xl font-bold">Métricas de acesso</h1>
      <div className="mt-4 flex items-center gap-2">
        <label htmlFor="periodo" className="font-semibold">Período</label>
        <select id="periodo" value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded border px-2 py-1">
          <option value={7}>Últimos 7 dias</option>
          <option value={30}>Últimos 30 dias</option>
          <option value={90}>Últimos 90 dias</option>
        </select>
      </div>
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      {!err && rows === null && <p className="mt-4">Carregando...</p>}
      {rows && views === 0 && <p className="mt-6">Ainda não há acessos neste período.</p>}
      {rows && views > 0 && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="card p-4"><p>Visualizações</p><p className="text-3xl font-bold">{views}</p></div>
            <div className="card p-4"><p>Visitantes</p><p className="text-3xl font-bold">{visitors}</p></div>
            <div className="card p-4"><p>Média por dia</p><p className="text-3xl font-bold">{(views / days).toFixed(1).replace(".", ",")}</p></div>
          </div>
          <section className="card mt-6 p-4">
            <h2 className="text-xl font-bold">Visualizações por dia</h2>
            <div className="mt-4 flex h-40 items-end gap-[2px]">
              {series.map((s) => (
                <div
                  key={s.d}
                  title={`${dm(s.d)}: ${s.n} visualizações`}
                  className="flex-1"
                  style={{ height: `${(s.n / max) * 100}%`, minHeight: s.n ? 2 : 0, background: "var(--brand-blue)" }}
                />
              ))}
            </div>
            <div className="mt-1 flex gap-[2px] text-xs">
              {series.map((s, i) => (
                <div key={s.d} className="relative flex-1">
                  {i % every === 0 && <span className="absolute left-0 whitespace-nowrap">{dm(s.d)}</span>}
                </div>
              ))}
            </div>
            <div className="h-4" />
          </section>
          <HoursChart rows={rows} />
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <Table title="Abas" names={PAGES} field="pages" rows={rows} />
            <Table title="Origem das visitas" names={SOURCES} field="sources" rows={rows} />
            <Table title="Aparelho das visitas" names={DEVICES} field="devices" rows={rows} />
          </div>
        </>
      )}
      <p className="mt-8 text-sm">Contagem anônima: não guardamos IP nem dados pessoais.</p>
    </div>
  );
}

export default function MetricasPage() {
  return (
    <AdminGuard need="admin">
      <Metrics />
    </AdminGuard>
  );
}
