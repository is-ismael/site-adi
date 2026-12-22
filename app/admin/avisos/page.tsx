"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminGuard from "@/components/AdminGuard";
import { useAuth } from "@/components/AuthProvider";
import { scrollToId } from "@/lib/scroll";
import { asset } from "@/lib/asset";
import {
  archiveNotice,
  duplicateNotice,
  friendlyError,
  listNoticesForAdmin,
  listUpcomingEvents,
  publishNotice,
  reorderNotices,
  saveNotice,
  setItemState,
  sortNotices,
} from "@/lib/data";
import StateActions, { STATE_MSG } from "@/components/StateActions";
import { DEPARTMENTS, deptLabel } from "@/lib/departments";
import { addDaysISO, formatDateBR, shortDateBR, todayISO } from "@/lib/dates";
import { isEditor } from "@/lib/permissions";
import type { Department, EventDepartment, EventItem, ItemState, Notice, NoticeIconId } from "@/lib/types";
import NoticeIconPicker from "@/components/NoticeIconPicker";

type Situacao = "rascunho" | "agendado" | "no-ar" | "encerrado" | "retirado" | "oculto";

const SELOS: Record<Situacao, { label: string; cls: string }> = {
  rascunho: { label: "Rascunho", cls: "bg-gray-200 text-gray-900" },
  agendado: { label: "Agendado", cls: "bg-blue-100 text-blue-900" },
  "no-ar": { label: "No ar", cls: "bg-green-100 text-green-900" },
  encerrado: { label: "Encerrado", cls: "bg-amber-100 text-amber-900" },
  retirado: { label: "Retirado do ar", cls: "bg-red-100 text-red-900" },
  oculto: { label: "Oculto", cls: "bg-gray-300 text-gray-900" },
};

const FILTROS: { value: Situacao | "todos"; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "no-ar", label: "No ar" },
  { value: "agendado", label: "Agendados" },
  { value: "rascunho", label: "Rascunhos" },
  { value: "encerrado", label: "Encerrados" },
  { value: "retirado", label: "Retirados" },
  { value: "oculto", label: "Ocultos" },
];

function situacao(n: Notice, today: string): Situacao {
  if (n.state === "hidden") return "oculto";
  if (n.status === "draft") return "rascunho";
  if (n.status === "archived") return "retirado";
  if (n.endDate < today) return "encerrado";
  if (n.startDate && n.startDate > today) return "agendado";
  return "no-ar";
}

type GrupoEvento = { ids: string[]; inicio: string; fim: string; titulo: string; departamento: EventDepartment };

/** Junta os dias seguidos de um mesmo evento (um documento por dia) numa só opção. */
function agrupar(eventos: EventItem[]): GrupoEvento[] {
  const grupos: GrupoEvento[] = [];
  for (const e of eventos) {
    const g = grupos.find((x) => x.titulo === e.title && x.departamento === e.department && addDaysISO(x.fim, 1) === e.date);
    if (g) {
      g.ids.push(e.id);
      g.fim = e.date;
    } else grupos.push({ ids: [e.id], inicio: e.date, fim: e.date, titulo: e.title, departamento: e.department });
  }
  return grupos;
}

function pad(v: number) {
  return String(v).padStart(2, "0");
}

function formatCreated(d: Date | null): string {
  if (!d) return "—";
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} às ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const input = "rounded-[10px] border border-line px-3 min-h-11";

function Manager() {
  const { user, profile } = useAuth();
  const [filtro, setFiltro] = useState<Situacao | "todos">("todos");
  const [startDate, setStartDate] = useState(() => todayISO());
  const admin = isEditor(profile); // escolhe o departamento (inclusive Geral) e ordena
  const [items, setItems] = useState<Notice[]>([]);
  const [editId, setEditId] = useState<string | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [department, setDepartment] = useState<Department | "">(admin ? "" : (profile?.department ?? ""));
  const [link, setLink] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [endDate, setEndDate] = useState(() => addDaysISO(todayISO(), 7));
  const [eventIds, setEventIds] = useState<string[]>([]);
  const [eventDate, setEventDate] = useState("");
  const [icon, setIcon] = useState<NoticeIconId>("alfinete");
  const [eventos, setEventos] = useState<GrupoEvento[]>([]);
  const [pinned, setPinned] = useState(false);
  const [showPublished, setShowPublished] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setItems(await listNoticesForAdmin(profile));
      const proximos = await listUpcomingEvents(91);
      setEventos(agrupar(proximos.filter((ev) => isEditor(profile) || ev.department === profile.department)));
    } catch (e) {
      setErr(friendlyError(e));
    }
  }, [profile]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function reset() {
    setFormOpen(false);
    setEditId(undefined);
    setTitle("");
    setText("");
    setDepartment(admin ? "" : (profile?.department ?? ""));
    setLink("");
    setLinkLabel("");
    setImageUrl("");
    setEventIds([]);
    setEventDate("");
    setIcon("alfinete");
    setStartDate(todayISO());
    setEndDate(addDaysISO(todayISO(), 7));
    setPinned(false);
    setShowPublished(false);
  }

  function startEdit(n: Notice) {
    scrollToId("area-form");
    setEditId(n.id);
    setTitle(n.title);
    setText(n.text);
    setDepartment(n.department ?? "");
    setLink(n.link);
    setLinkLabel(n.linkLabel);
    setImageUrl(n.imageUrl);
    setEventIds(n.eventIds);
    setIcon(n.icon);
    setEventDate(n.eventDate);
    setStartDate(n.startDate || todayISO());
    setEndDate(n.endDate);
    setPinned(n.pinned);
    setShowPublished(n.showPublished);
    setMsg("");
    setErr("");
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    save("published");
  }

  async function save(status: "draft" | "published") {
    if (!user || !profile) return;
    if (!title.trim()) {
      setErr("Informe o título.");
      return;
    }
    setMsg("");
    setErr("");
    const dept: Department | null = admin ? (department === "" ? null : department) : profile.department;
    if (!admin && !dept) {
      setErr("Você não tem permissão para esta ação.");
      return;
    }
    const today = todayISO();
    if (endDate > addDaysISO(today, 90)) {
      setErr("A data de \"Mostrar até\" pode ser no máximo 90 dias à frente.");
      return;
    }
    if (!startDate || startDate > endDate) {
      setErr("A data de \"Publicar a partir de\" não pode ser depois de \"Mostrar até\".");
      return;
    }
    const l = link.trim();
    if (l && !l.startsWith("https://")) {
      setErr("O link deve começar com https://");
      return;
    }
    if (l && !linkLabel.trim()) {
      setErr("Informe o texto do botão do link.");
      return;
    }
    const img = imageUrl.trim();
    if ((img && !(img.startsWith("https://") || img.startsWith("/avisos/"))) || img.length > 500) {
      setErr("A imagem deve começar com https:// (até 500 caracteres).");
      return;
    }
    setBusy(true);
    try {
      await saveNotice({ title, text, department: dept, link: l, linkLabel, imageUrl: img, startDate, endDate, status, pinned, showPublished, eventIds, eventDate, icon }, profile, editId);
      setMsg(status === "draft" ? "Rascunho salvo." : startDate > today ? "Aviso agendado." : "Aviso publicado.");
      reset();
      scrollToId("area-form");
      await load();
    } catch (e2) {
      setErr(friendlyError(e2));
    }
    setBusy(false);
  }

  function onState(n: Notice, s: ItemState) {
    if (editId === n.id && s === "deleted") reset();
    act(() => setItemState("notices", n.id, s, profile!), STATE_MSG[s]);
  }

  async function act(fn: () => Promise<void>, ok: string) {
    if (!profile) return;
    setMsg("");
    setErr("");
    try {
      await fn();
      setMsg(ok);
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  function onArchive(n: Notice) {
    if (!window.confirm("Retirar este aviso do ar?")) return;
    act(() => archiveNotice(n.id, profile!), "Aviso retirado do ar.");
  }

  // Vínculo atual: opção da lista, ou "atual" se o evento já saiu dela.
  const vinculo = eventIds.length === 0 ? "" : (eventos.find((g) => g.ids.some((i) => eventIds.includes(i)))?.ids[0] ?? "atual");

  function onVincular(valor: string) {
    if (valor === "atual") return;
    const g = eventos.find((x) => x.ids[0] === valor);
    const anterior = eventos.find((x) => x.ids[0] === vinculo);
    setEventIds(g ? g.ids : []);
    // Troca a data só se ela veio do evento anterior ou está vazia.
    if (!eventDate || eventDate === anterior?.inicio) setEventDate(g?.inicio ?? "");
  }

  const today = todayISO();
  const visiveis = items.filter((n) => filtro === "todos" || situacao(n, today) === filtro);
  const mostrarOrdem = admin && (filtro === "todos" || filtro === "no-ar" || filtro === "agendado");
  // Avisos que entram na ordem do mural (no ar/agendados), na ordem exibida.
  const ordenaveis = mostrarOrdem
    ? visiveis.filter((n) => {
        const s = situacao(n, today);
        return s === "no-ar" || s === "agendado";
      })
    : [];

  async function mover(n: Notice, dir: -1 | 1) {
    if (!profile || !admin) return;
    const pos = ordenaveis.findIndex((x) => x.id === n.id);
    const viz = ordenaveis[pos + dir];
    if (pos < 0 || !viz || viz.pinned !== n.pinned) return;
    setMsg("");
    setErr("");
    try {
      // Troca de posição na lista exibida; se faltar `order` em algum aviso, numera todos (1..n) antes.
      const base = items.some((x) => x.order === null)
        ? items.map((x, i) => ({ id: x.id, order: i + 1 }))
        : items.map((x) => ({ id: x.id, order: x.order as number }));
      const oa = base.find((b) => b.id === n.id)!;
      const ob = base.find((b) => b.id === viz.id)!;
      const t = oa.order;
      oa.order = ob.order;
      ob.order = t;
      const changed = items.some((x) => x.order === null) ? base : [oa, ob];
      await reorderNotices(changed, profile);
      const mapa = new Map(base.map((b) => [b.id, b.order]));
      setItems(
        items
          .map((x) => ({ ...x, order: mapa.get(x.id) ?? x.order }))
          .sort(sortNotices),
      );
      setMsg("Ordem atualizada.");
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Avisos</h1>
      <div id="area-form" className="mt-6 scroll-mt-20">
        {!formOpen && !editId ? (
          <button type="button" onClick={() => { setFormOpen(true); setMsg(""); setErr(""); }} className="btn-primary">+ Adicionar aviso</button>
        ) : (
      <form onSubmit={onSubmit} className="card flex flex-col gap-4 p-5">
        <h2 className="text-xl font-bold">{editId ? "Editar aviso" : "Novo aviso"}</h2>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-titulo" className="font-semibold">Título</label>
          <input id="av-titulo" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
        </div>
        <NoticeIconPicker value={icon} onChange={setIcon} />
        <div className="flex flex-col gap-1">
          <label htmlFor="av-texto" className="font-semibold">Texto</label>
          <textarea
            id="av-texto"
            rows={4}
            maxLength={400}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="rounded-[10px] border border-line px-3 py-2"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-dep" className="font-semibold">Departamento</label>
          <select
            id="av-dep"
            value={admin ? department : (profile?.department ?? "")}
            disabled={!admin}
            onChange={(e) => setDepartment(e.target.value as Department | "")}
            className={input}
          >
            {admin && <option value="">Geral</option>}
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>{deptLabel(d)}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-link" className="font-semibold">Link (opcional)</label>
          <input id="av-link" type="url" maxLength={300} placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} className={input} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-label" className="font-semibold">Texto do botão (opcional)</label>
          <input id="av-label" maxLength={30} placeholder="Fazer inscrição" value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} className={input} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-imagem" className="font-semibold">Imagem (opcional)</label>
          <input
            id="av-imagem"
            type="text"
            maxLength={500}
            placeholder="https://..."
            aria-describedby="av-imagem-ajuda"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className={input}
          />
          <p id="av-imagem-ajuda" className="text-sm">Cole o endereço de uma imagem (https://...)</p>
          {(imageUrl.trim().startsWith("https://") || imageUrl.trim().startsWith("/avisos/")) && (
            <img
              src={imageUrl.trim().startsWith("/") ? asset(imageUrl.trim()) : imageUrl.trim()}
              alt="Pré-visualização da imagem do aviso"
              className="mt-2 h-24 w-auto max-w-full self-start rounded-[10px] border border-line object-cover"
            />
          )}
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-inicio" className="font-semibold">Publicar a partir de</label>
          <input id="av-inicio" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className={input} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-data" className="font-semibold">Mostrar até</label>
          <input id="av-data" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className={input} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-evento" className="font-semibold">Evento relacionado (opcional)</label>
          <select id="av-evento" value={vinculo} onChange={(e) => onVincular(e.target.value)} aria-describedby="av-evento-ajuda" className={input}>
            <option value="">Nenhum</option>
            {vinculo === "atual" && <option value="atual">Evento já vinculado</option>}
            {eventos.map((g) => (
              <option key={g.ids[0]} value={g.ids[0]}>
                {shortDateBR(g.inicio)}{g.fim !== g.inicio ? ` a ${shortDateBR(g.fim)}` : ""} · {g.titulo}
              </option>
            ))}
          </select>
          <p id="av-evento-ajuda" className="text-sm">Enquanto o aviso estiver no ar, o mural mostra só o aviso, sem repetir o evento.</p>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-quando" className="font-semibold">Data na lista do mural (opcional)</label>
          <input id="av-quando" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className={input} />
        </div>
        <label className="flex min-h-11 items-center gap-2 font-semibold">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="h-5 w-5" />
          Fixar no topo
        </label>
        <label className="flex min-h-11 items-center gap-2 font-semibold">
          <input type="checkbox" checked={showPublished} onChange={(e) => setShowPublished(e.target.checked)} className="h-5 w-5" />
          Mostrar data de publicação
        </label>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={() => save("draft")} className="btn-secondary disabled:opacity-60">
            Salvar rascunho
          </button>
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
            {busy ? "Salvando..." : "Publicar"}
          </button>
          <button type="button" onClick={reset} className="btn-secondary">Cancelar</button>
        </div>
      </form>
        )}
      </div>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      <div className="mt-6 flex flex-col gap-1">
        <label htmlFor="av-filtro" className="font-semibold">Mostrar</label>
        <select id="av-filtro" value={filtro} onChange={(e) => setFiltro(e.target.value as Situacao | "todos")} className={input + " self-start"}>
          {FILTROS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </div>
      <ul className="mt-4 flex flex-col gap-3">
        {visiveis.map((n) => {
          const sit = situacao(n, today);
          const selo = SELOS[sit];
          return (
            <li key={n.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-bold break-words">
                  <span className={`mr-2 inline-block rounded-full px-3 py-1 text-sm font-semibold ${selo.cls}`}>{selo.label}</span>
                  {n.pinned ? "(Fixado) " : ""}{n.title}
                </p>
                <p className="text-sm">
                  {n.department ? deptLabel(n.department) : "Geral"} · No ar de {n.startDate ? formatDateBR(n.startDate) : "—"} até {formatDateBR(n.endDate)}
                </p>
                <p className="text-sm">Criado em {formatCreated(n.createdAt)} por {n.createdByName || "—"}</p>
                {n.updatedByName && <p className="text-sm">Alterado por {n.updatedByName}</p>}
                {n.state === "hidden" && <p className="text-sm">Oculto por {n.stateByName || "—"}</p>}
                {n.text && <p className="break-words">{n.text}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => startEdit(n)} className="btn-secondary">Editar</button>
                {(sit === "rascunho" || sit === "retirado") && (
                  <button type="button" onClick={() => act(() => publishNotice(n.id, profile!), "Aviso publicado.")} className="btn-primary">Publicar</button>
                )}
                {(sit === "no-ar" || sit === "agendado") && (
                  <button type="button" onClick={() => onArchive(n)} className="btn-secondary">Retirar do ar</button>
                )}
                <button type="button" onClick={() => act(() => duplicateNotice(n, profile!), "Rascunho criado.")} className="btn-secondary">Duplicar</button>
                {ordenaveis.some((x) => x.id === n.id) && (() => {
                  const pos = ordenaveis.findIndex((x) => x.id === n.id);
                  const ant = ordenaveis[pos - 1];
                  const prox = ordenaveis[pos + 1];
                  const btn = "btn-secondary min-h-11 min-w-11 disabled:opacity-50";
                  return (
                    <>
                      <button type="button" aria-label={`Subir aviso ${n.title}`} disabled={!ant || ant.pinned !== n.pinned} onClick={() => mover(n, -1)} className={btn}>↑ Subir</button>
                      <button type="button" aria-label={`Descer aviso ${n.title}`} disabled={!prox || prox.pinned !== n.pinned} onClick={() => mover(n, 1)} className={btn}>↓ Descer</button>
                    </>
                  );
                })()}
                <StateActions state={n.state} name={`o aviso "${n.title}"`} onChange={(s) => onState(n, s)} />
              </div>
            </li>
          );
        })}
        {visiveis.length === 0 && <li>Nenhum aviso encontrado.</li>}
      </ul>
    </div>
  );
}

export default function AvisosAdminPage() {
  return (
    <AdminGuard>
      <Manager />
    </AdminGuard>
  );
}
