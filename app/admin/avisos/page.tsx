"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminGuard from "@/components/AdminGuard";
import { useAuth } from "@/components/AuthProvider";
import { asset } from "@/lib/asset";
import { deleteNotice, friendlyError, listNoticesForAdmin, saveNotice } from "@/lib/data";
import { DEPARTMENTS } from "@/lib/departments";
import { addDaysISO, formatDateBR, todayISO } from "@/lib/dates";
import { isAdmin } from "@/lib/permissions";
import type { Department, Notice } from "@/lib/types";

const input = "rounded-[10px] border border-line px-3 min-h-11";

function Manager() {
  const { user, profile } = useAuth();
  const admin = isAdmin(profile);
  const [items, setItems] = useState<Notice[]>([]);
  const [editId, setEditId] = useState<string | undefined>();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [department, setDepartment] = useState<Department | "">(admin ? "" : (profile?.department ?? ""));
  const [link, setLink] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [endDate, setEndDate] = useState(() => addDaysISO(todayISO(), 7));
  const [pinned, setPinned] = useState(false);
  const [showPublished, setShowPublished] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setItems(await listNoticesForAdmin(profile));
    } catch (e) {
      setErr(friendlyError(e));
    }
  }, [profile]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function reset() {
    setEditId(undefined);
    setTitle("");
    setText("");
    setDepartment(admin ? "" : (profile?.department ?? ""));
    setLink("");
    setLinkLabel("");
    setImageUrl("");
    setEndDate(addDaysISO(todayISO(), 7));
    setPinned(false);
    setShowPublished(false);
  }

  function startEdit(n: Notice) {
    setEditId(n.id);
    setTitle(n.title);
    setText(n.text);
    setDepartment(n.department ?? "");
    setLink(n.link);
    setLinkLabel(n.linkLabel);
    setImageUrl(n.imageUrl);
    setEndDate(n.endDate);
    setPinned(n.pinned);
    setShowPublished(n.showPublished);
    setMsg("");
    setErr("");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || !profile) return;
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
      await saveNotice({ title, text, department: dept, link: l, linkLabel, imageUrl: img, endDate, pinned, showPublished }, user.uid, editId);
      setMsg(editId ? "Aviso atualizado." : "Aviso publicado.");
      reset();
      await load();
    } catch (e2) {
      setErr(friendlyError(e2));
    }
    setBusy(false);
  }

  async function onDelete(n: Notice) {
    if (!window.confirm("Tem certeza que deseja excluir?")) return;
    setMsg("");
    setErr("");
    try {
      await deleteNotice(n.id);
      if (editId === n.id) reset();
      setMsg("Aviso excluído.");
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  const today = todayISO();

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Avisos</h1>
      <form onSubmit={onSubmit} className="card mt-6 flex flex-col gap-4 p-5">
        <h2 className="text-xl font-bold">{editId ? "Editar aviso" : "Novo aviso"}</h2>
        <div className="flex flex-col gap-1">
          <label htmlFor="av-titulo" className="font-semibold">Título</label>
          <input id="av-titulo" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
        </div>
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
              <option key={d} value={d}>{d}</option>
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
          <label htmlFor="av-data" className="font-semibold">Mostrar até</label>
          <input id="av-data" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className={input} />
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
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
            {busy ? "Salvando..." : editId ? "Salvar alterações" : "Publicar"}
          </button>
          {editId && (
            <button type="button" onClick={reset} className="btn-secondary">Cancelar</button>
          )}
        </div>
      </form>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      <ul className="mt-6 flex flex-col gap-3">
        {items.map((n) => (
          <li key={n.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-bold break-words">
                {n.pinned ? "(Fixado) " : ""}{n.title}
              </p>
              <p className="text-sm">
                {n.department ?? "Geral"} · até {formatDateBR(n.endDate)}
                {n.endDate < today ? " (vencido)" : ""}
              </p>
              {n.text && <p className="break-words">{n.text}</p>}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => startEdit(n)} className="btn-secondary">Editar</button>
              <button type="button" onClick={() => onDelete(n)} className="btn-danger">Excluir</button>
            </div>
          </li>
        ))}
        {items.length === 0 && <li>Nenhum aviso cadastrado.</li>}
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
