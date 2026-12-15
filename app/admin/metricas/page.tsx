"use client";

import { useEffect, useMemo, useState } from "react";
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
    <AdminGuard adminOnly>
      <Metrics />
    </AdminGuard>
  );
}
