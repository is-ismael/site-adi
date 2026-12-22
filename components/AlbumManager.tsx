"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { scrollToId } from "@/lib/scroll";
import StateActions, { HiddenBadge, STATE_MSG } from "@/components/StateActions";
import { friendlyError, listAlbums, reorderAlbums, saveAlbum, setItemState } from "@/lib/data";
import { formatDateBR } from "@/lib/dates";
import published from "@/lib/albums.json";
import type { Album } from "@/lib/types";

const input = "min-h-11 rounded-[10px] border border-line px-3";
const LINK = /^https:\/\/(photos\.app\.goo\.gl\/[A-Za-z0-9_-]+|photos\.google\.com\/share\/[A-Za-z0-9_?=&%.-]+)$/;

/** Quantas fotos do álbum já estão no site publicado. */
function photoCount(url: string): number {
  return (published as { url: string; photos: string[] }[]).find((a) => a.url === url)?.photos.length ?? 0;
}

export default function AlbumManager() {
  const { user, profile } = useAuth();
  const [items, setItems] = useState<Album[]>([]);
  const [editId, setEditId] = useState<string | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await listAlbums(true));
    } catch (e) {
      setErr(friendlyError(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function reset() {
    setFormOpen(false);
    setEditId(undefined);
    setTitle("");
    setUrl("");
  }

  async function run(action: () => Promise<void>, ok: string) {
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      await action();
      setMsg(ok);
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
    setBusy(false);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || !profile) {
      setErr("Seu acesso expirou. Entre novamente para salvar.");
      return;
    }
    const link = url.trim();
    if (!title.trim()) {
      setErr("Informe o nome do álbum.");
      return;
    }
    if (!LINK.test(link)) {
      setErr("Cole o link de compartilhamento do Google Fotos (começa com https://photos.app.goo.gl/).");
      return;
    }
    if (items.some((a) => a.url === link && a.id !== editId)) {
      setErr("Este link já está na lista.");
      return;
    }
    // Álbum novo entra no começo da lista; editar mantém a posição.
    const order = items.find((a) => a.id === editId)?.order ?? (items.length ? items[0].order - 1 : 0);
    run(async () => {
      await saveAlbum({ title, url: link, order }, profile, editId);
      reset();
      scrollToId("area-form");
    }, "Álbum salvo.");
  }

  function move(i: number, dir: -1 | 1) {
    if (!user) return;
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    run(() => reorderAlbums(next.map((a, n) => ({ id: a.id, order: n })), user.uid), "Ordem atualizada.");
  }

  function createdText(a: Album): string {
    const d = a.createdAt;
    const when = d ? ` em ${formatDateBR(new Intl.DateTimeFormat("en-CA").format(d))}` : "";
    return `Criado por ${a.createdByName || "—"}${when}`;
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Álbuns de fotos</h1>
      <div id="area-form" className="mt-6 scroll-mt-20">
        {!formOpen && !editId ? (
          <button type="button" onClick={() => { setFormOpen(true); setMsg(""); setErr(""); }} className="btn-primary">+ Adicionar álbum</button>
        ) : (
      <form onSubmit={onSubmit} noValidate className="card flex flex-col gap-4 p-5">
        <h2 className="text-xl font-bold">{editId ? "Editar álbum" : "Novo álbum"}</h2>
        <div className="flex flex-col gap-1">
          <label htmlFor="al-nome" className="font-semibold">Nome do álbum</label>
          <input id="al-nome" maxLength={60} placeholder="Aniversário 2026" value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="al-link" className="font-semibold">Link do Google Fotos</label>
          <input id="al-link" type="url" maxLength={300} placeholder="https://photos.app.goo.gl/..." aria-describedby="al-ajuda" value={url} onChange={(e) => setUrl(e.target.value)} className={input} />
          <p id="al-ajuda" className="text-sm">
            No Google Fotos, abra o álbum, toque em Compartilhar e em &quot;Criar link&quot;. Deixe a opção &quot;Colaborar&quot; desligada. Todos os visitantes do site poderão ver as fotos.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">{editId ? "Salvar alterações" : "Salvar álbum"}</button>
          <button type="button" onClick={reset} className="btn-secondary">Cancelar</button>
        </div>
      </form>
        )}
      </div>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      <ul className="mt-6 flex flex-col gap-3">
        {items.map((a, i) => (
          <li key={a.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-bold">{a.title} <HiddenBadge state={a.state} by={a.stateByName} /></p>
              <p className="text-sm">{createdText(a)}</p>
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="break-all text-sm underline">{a.url}</a>
              <p className="text-sm">
                {a.state === "hidden" ? "Não aparece no site." : photoCount(a.url) ? `${photoCount(a.url)} fotos passando no site.` : "O cartão já aparece no site; as fotos entram na próxima atualização do site."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => move(i, -1)} disabled={busy || i === 0} aria-label={`Subir ${a.title}`} className="btn-secondary disabled:opacity-40">↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={busy || i === items.length - 1} aria-label={`Descer ${a.title}`} className="btn-secondary disabled:opacity-40">↓</button>
              <button type="button" onClick={() => { scrollToId("area-form"); setEditId(a.id); setTitle(a.title); setUrl(a.url); setMsg(""); setErr(""); }} className="btn-secondary">Editar</button>
              <StateActions
                state={a.state}
                name={`o álbum "${a.title}"`}
                disabled={busy}
                onChange={(s) => profile && run(() => setItemState("albums", a.id, s, profile), STATE_MSG[s])}
              />
            </div>
          </li>
        ))}
        {items.length === 0 && <li>Nenhum álbum cadastrado.</li>}
      </ul>
    </div>
  );
}
