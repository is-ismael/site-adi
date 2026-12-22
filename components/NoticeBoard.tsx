"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import EventDetails from "@/components/EventDetails";
import { asset } from "@/lib/asset";
import { listActiveNotices, listUpcomingEvents } from "@/lib/data";
import { shortDateBR } from "@/lib/dates";
import { DEPT_COLORS, deptLabel } from "@/lib/departments";
import type { Photo } from "@/lib/photos";
import type { EventDepartment, EventItem, Notice } from "@/lib/types";

type Estado<T> = { status: "loading" } | { status: "ok"; items: T[] } | { status: "error" };

type Item =
  | { kind: "notice"; id: string; data: Notice }
  | { kind: "event"; id: string; data: EventItem };

const INTERVALO = 6000;

const linkCls = "font-bold text-brand underline underline-offset-2 hover:text-navy";

/** "hoje", "ontem", "há N dias", "há N semanas" a partir de uma data. */
function tempoRelativo(d: Date | null, agora: Date = new Date()): string {
  if (!d) return "";
  const dia = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dias = Math.max(0, Math.round((dia(agora) - dia(d)) / 86400000));
  if (dias === 0) return "hoje";
  if (dias === 1) return "ontem";
  if (dias < 7) return `há ${dias} dias`;
  const sem = Math.floor(dias / 7);
  return sem === 1 ? "há 1 semana" : `há ${sem} semanas`;
}

function Selo({ dep }: { dep: EventDepartment | null }) {
  const base =
    "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-slate-900";
  if (!dep) return <span className={`${base} border-slate-300 bg-slate-100`}>Geral</span>;
  const c = DEPT_COLORS[dep];
  return (
    <span className={base} style={{ backgroundColor: c.bg, borderColor: c.border }}>
      {deptLabel(dep)}
    </span>
  );
}

// Alfinete de mural (aviso).
function IconeAviso() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M12 17v5" />
      <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
    </svg>
  );
}

function IconeCalendario() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

/** Evento: data curta. Comunicado: a data informada; sem ela, "há N dias" só com showPublished (RN16). */
function meta(it: Item): string {
  if (it.kind === "event") return shortDateBR(it.data.date);
  if (it.data.eventDate) return shortDateBR(it.data.eventDate);
  return it.data.showPublished ? tempoRelativo(it.data.updatedAt) : "";
}

/** Texto do aviso: respeita as quebras digitadas; linhas com emoji viram itens (RN16, §3 item 4). */
function TextoAviso({ texto }: { texto: string }) {
  return (
    <div className="max-w-[60ch] whitespace-pre-line break-words text-[16px] leading-relaxed md:text-[17px]">
      {texto.split("\n").map((linha, i) => {
        const t = linha.trim();
        if (!t) return <span key={i} className="block h-3" aria-hidden="true" />;
        const comEmoji = /^\p{Extended_Pictographic}/u.test(t);
        return (
          <p key={i} className={comEmoji ? "mt-2 first:mt-0" : undefined}>
            {t}
          </p>
        );
      })}
    </div>
  );
}

/** Mural de avisos (§3, item 4): carrossel de comunicados ativos e eventos dos próximos 7 dias. */
export default function NoticeBoard({ photos = [] }: { photos?: Photo[] }) {
  const router = useRouter();
  const [avisos, setAvisos] = useState<Estado<Notice>>({ status: "loading" });
  const [eventos, setEventos] = useState<Estado<EventItem>>({ status: "loading" });
  const [idx, setIdx] = useState(0);
  const [hover, setHover] = useState(false);
  const [foco, setFoco] = useState(false);
  const [manual, setManual] = useState(false);
  const [oculto, setOculto] = useState(false);
  const [reduzido, setReduzido] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const [aberto, setAberto] = useState<EventItem | null>(null);
  const [removidos, setRemovidos] = useState<string[]>([]);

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

  // prefers-reduced-motion e visibilidade da aba.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => setReduzido(mq.matches);
    const onVis = () => setOculto(document.hidden);
    onMq();
    onVis();
    mq.addEventListener("change", onMq);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      mq.removeEventListener("change", onMq);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Evento já anunciado por um aviso no ar não se repete no mural.
  const anunciados = new Set(avisos.status === "ok" ? avisos.items.flatMap((n) => n.eventIds) : []);

  const itens: Item[] = [
    ...(avisos.status === "ok"
      ? avisos.items.map((n): Item => ({ kind: "notice", id: `n-${n.id}`, data: n }))
      : []),
    ...(eventos.status === "ok"
      ? eventos.items
          .filter((e) => !removidos.includes(e.id) && !anunciados.has(e.id))
          .map((e): Item => ({ kind: "event", id: `e-${e.id}`, data: e }))
      : []),
  ];
  const total = itens.length;
  const atual = total > 0 ? Math.min(idx, total - 1) : 0;
  const pausado = hover || foco || manual || oculto;
  const auto = !reduzido && !pausado && total > 1;

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % total), INTERVALO);
    return () => clearInterval(t);
  }, [auto, total, atual]);

  function ir(i: number) {
    setIdx(((i % total) + total) % total);
  }

  function onTouchEnd(x: number) {
    if (touchX === null || total < 2) return;
    const dx = x - touchX;
    setTouchX(null);
    if (Math.abs(dx) >= 40) ir(atual + (dx < 0 ? 1 : -1));
  }

  const carregando = avisos.status === "loading" || eventos.status === "loading";
  const erro = avisos.status === "error" && eventos.status === "error";
  const item = itens[atual];
  const foto = item && photos.length > 0 ? photos[atual % photos.length] : null;
  // Comunicado com imagem usa a imagem dele; senão, o rodízio das fotos (RN16).
  const imagemAviso = item?.kind === "notice" && item.data.imageUrl ? item.data.imageUrl : "";
  const fundo = imagemAviso
    ? imagemAviso.startsWith("/") ? asset(imagemAviso) : imagemAviso
    : foto ? asset(foto.src) : null;

  return (
    <section data-reveal className="reveal card p-4 sm:p-6" aria-labelledby="mural-titulo">
      <h2 id="mural-titulo" className="mb-5 text-center text-2xl font-bold">
        Mural de avisos
      </h2>

      {carregando && (
        <div aria-busy="true">
          <p className="mb-3 text-base">Carregando avisos...</p>
          <div className="mural-skel h-[220px] w-full rounded-xl bg-slate-200 motion-safe:animate-pulse lg:h-[300px]" />
        </div>
      )}

      {!carregando && erro && (
        <p className="text-base text-slate-600">Não foi possível carregar os avisos.</p>
      )}

      {!carregando && !erro && total === 0 && (
        <p className="text-base">
          Nenhum aviso no momento.{" "}
          <Link href="/calendario" className={linkCls}>
            Veja o calendário completo.
          </Link>
        </p>
      )}

      {!carregando && item && (
        <div
          className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_300px]"
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          onFocus={() => setFoco(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFoco(false);
          }}
        >
          {/* Destaque */}
          <div
            className="relative h-[220px] min-w-0 overflow-hidden rounded-xl bg-navy lg:h-auto lg:min-h-[300px]"
            onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
            onTouchEnd={(e) => onTouchEnd(e.changedTouches[0].clientX)}
          >
            <div key={item.id} className="mural-slide absolute inset-0">
              {fundo && (
                <img src={fundo} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )}
              <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/40 to-black/10" />
              <div className="absolute inset-x-0 bottom-0 min-w-0 p-4 sm:p-5">
                <Selo dep={item.data.department} />
                <p className="mt-2 line-clamp-3 break-words text-xl font-bold leading-tight text-white sm:text-2xl">
                  {item.data.title}
                </p>
              </div>
            </div>
            {auto && (
              <div className="absolute inset-x-0 top-0 h-1 bg-white/20" aria-hidden="true">
                <div key={`${atual}-${auto}`} className="mural-bar h-full bg-gold" />
              </div>
            )}
          </div>

          {/* Detalhes */}
          <div key={`d-${item.id}`} className="mural-slide flex min-w-0 flex-col gap-3 py-1">
            {(item.kind === "event" || item.data.showPublished) && (
              <p className="text-sm font-bold text-brand" aria-live={pausado ? "polite" : "off"}>
                {item.kind === "event"
                  ? [shortDateBR(item.data.date), item.data.time, item.data.location].filter(Boolean).join(" · ")
                  : `Publicado ${tempoRelativo(item.data.updatedAt)}`}
              </p>
            )}
            {item.kind === "notice" && item.data.text && (
              <TextoAviso texto={item.data.text} />
            )}
            {item.kind === "event" && (
              <p className="line-clamp-6 whitespace-pre-wrap break-words text-base">
                {item.data.description || "Sem descrição."}
              </p>
            )}
            {item.kind === "notice" && item.data.link && (
              <a
                href={item.data.link}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary self-start"
              >
                {item.data.linkLabel || "Mais informações"}
              </a>
            )}
            {item.kind === "event" && (
              <button type="button" className="btn-secondary self-start" onClick={() => setAberto(item.data)}>
                Mais informações
              </button>
            )}
          </div>

          {/* Lista */}
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold">Em destaque</h3>
              {total > 1 && !reduzido && (
                <button
                  type="button"
                  aria-pressed={manual}
                  onClick={() => setManual((v) => !v)}
                  className="min-h-11 rounded-[10px] border border-line px-3 text-sm font-bold text-slate-800 hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {manual ? "Continuar" : "Pausar"}
                </button>
              )}
            </div>
            <ul className="mural-lista flex max-h-[19rem] flex-col gap-1 overflow-y-auto" aria-label="Itens do mural">
              {itens.map((it, i) => (
                <li key={it.id} className="min-w-0">
                  <button
                    type="button"
                    aria-current={i === atual ? "true" : undefined}
                    onClick={() => ir(i)}
                    className={`flex min-h-11 w-full min-w-0 items-center gap-2 rounded-xl border px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      i === atual
                        ? "border-blue-600 bg-blue-50 text-brand"
                        : "border-line hover:border-brand hover:bg-slate-50"
                    }`}
                  >
                    {it.kind === "notice" ? <IconeAviso /> : <IconeCalendario />}
                    <span className="min-w-0 flex-1 truncate text-base font-semibold">{it.data.title}</span>
                    <span className="shrink-0 text-xs text-slate-600">{meta(it)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <EventDetails
        event={aberto}
        onClose={() => setAberto(null)}
        onEdit={() => {
          setAberto(null);
          router.push("/calendario");
        }}
        onDeleted={(e) => {
          setAberto(null);
          setRemovidos((r) => [...r, e.id]);
        }}
      />
    </section>
  );
}
