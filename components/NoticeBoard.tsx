"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listActiveNotices, listUpcomingEvents } from "@/lib/data";
import { shortDateBR } from "@/lib/dates";
import { DEPT_COLORS } from "@/lib/departments";
import type { Department, EventItem, Notice } from "@/lib/types";

type Estado<T> = { status: "loading" } | { status: "ok"; items: T[] } | { status: "error" };

const linkCls = "font-bold text-brand underline underline-offset-2 hover:text-navy";

function Selo({ dep }: { dep: Department | null }) {
  const base =
    "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-slate-900";
  if (!dep) {
    return <span className={`${base} border-slate-300 bg-slate-100`}>Geral</span>;
  }
  const c = DEPT_COLORS[dep];
  return (
    <span className={base} style={{ backgroundColor: c.bg, borderColor: c.border }}>
      {dep}
    </span>
  );
}

/** Mural de avisos (§3, item 3): comunicados ativos e eventos dos próximos 7 dias. */
export default function NoticeBoard() {
  const [avisos, setAvisos] = useState<Estado<Notice>>({ status: "loading" });
  const [eventos, setEventos] = useState<Estado<EventItem>>({ status: "loading" });

  useEffect(() => {
    let vivo = true;
    Promise.allSettled([listActiveNotices(), listUpcomingEvents(7)]).then(([a, e]) => {
      if (!vivo) return;
      setAvisos(a.status === "fulfilled" ? { status: "ok", items: a.value } : { status: "error" });
      setEventos(e.status === "fulfilled" ? { status: "ok", items: e.value } : { status: "error" });
    });
    return () => {
      vivo = false;
    };
  }, []);

  return (
    <section data-reveal className="reveal card p-4 sm:p-6" aria-labelledby="mural-titulo">
      <h2 id="mural-titulo" className="mb-5 text-center text-2xl font-bold">
        Mural de avisos
      </h2>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="min-w-0">
          <h3 className="mb-3 text-lg font-bold">Comunicados</h3>
          {avisos.status === "loading" && <p className="text-base">Carregando avisos...</p>}
          {avisos.status === "error" && <p className="text-base">Não foi possível carregar os avisos.</p>}
          {avisos.status === "ok" && avisos.items.length === 0 && (
            <p className="text-base">
              Nenhum aviso no momento.{" "}
              <Link href="/calendario" className={linkCls}>
                Veja o calendário completo.
              </Link>
            </p>
          )}
          {avisos.status === "ok" && avisos.items.length > 0 && (
            <ul className="space-y-3">
              {avisos.items.map((a) => (
                <li key={a.id} className="min-w-0 rounded-xl border border-line bg-white p-4">
                  <Selo dep={a.department} />
                  <h4 className="mt-2 break-words text-lg font-bold">{a.title}</h4>
                  {a.text && <p className="mt-1 break-words text-base">{a.text}</p>}
                  {a.link && (
                    <a
                      href={a.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary mt-3"
                    >
                      {a.linkLabel || "Saiba mais"}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="mb-3 text-lg font-bold">Próximos 7 dias</h3>
          {eventos.status === "loading" && <p className="text-base">Carregando eventos...</p>}
          {eventos.status === "error" && <p className="text-base">Não foi possível carregar os eventos.</p>}
          {eventos.status === "ok" && eventos.items.length === 0 && (
            <p className="text-base">
              Nenhum evento nos próximos 7 dias.{" "}
              <Link href="/calendario" className={linkCls}>
                Veja o calendário completo.
              </Link>
            </p>
          )}
          {eventos.status === "ok" && eventos.items.length > 0 && (
            <ul className="space-y-3">
              {eventos.items.map((e) => (
                <li key={e.id} className="min-w-0">
                  <Link
                    href="/calendario"
                    className="block min-w-0 rounded-xl border border-line bg-white p-4 transition-colors hover:border-brand"
                  >
                    <p className="text-sm font-bold text-brand">
                      {shortDateBR(e.date)} · {e.time}
                    </p>
                    <div className="mt-2">
                      <Selo dep={e.department} />
                    </div>
                    <h4 className="mt-2 break-words text-lg font-bold">{e.title}</h4>
                    <p className="break-words text-sm">{e.location}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
