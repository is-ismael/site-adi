"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminGuard from "@/components/AdminGuard";
import { useAuth } from "@/components/AuthProvider";
import { deleteCongregation, friendlyError, listCongregations, saveCongregation } from "@/lib/data";
import type { Congregation } from "@/lib/types";

const input = "rounded-[10px] border border-line px-3";

function Manager() {
  const { user } = useAuth();
  const [items, setItems] = useState<Congregation[]>([]);
  const [editId, setEditId] = useState<string | undefined>();
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [pastorName, setPastorName] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await listCongregations());
    } catch (e) {
      setErr(friendlyError(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function reset() {
    setEditId(undefined);
    setName("");
    setLocation("");
    setPastorName("");
  }

  function startEdit(c: Congregation) {
    setEditId(c.id);
    setName(c.name);
    setLocation(c.location);
    setPastorName(c.pastorName);
    setMsg("");
    setErr("");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      await saveCongregation({ name, location, pastorName }, user.uid, editId);
      setMsg(editId ? "Congregação atualizada." : "Congregação cadastrada.");
      reset();
      await load();
    } catch (e2) {
      setErr(friendlyError(e2));
    }
    setBusy(false);
  }

  async function onDelete(c: Congregation) {
    if (!window.confirm("Tem certeza que deseja excluir?")) return;
    setMsg("");
    setErr("");
    try {
      await deleteCongregation(c.id);
      if (editId === c.id) reset();
      setMsg("Congregação excluída.");
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Congregações</h1>
      <form onSubmit={onSubmit} className="card mt-6 flex flex-col gap-4 p-5">
        <h2 className="text-xl font-bold">{editId ? "Editar congregação" : "Nova congregação"}</h2>
        <div className="flex flex-col gap-1">
          <label htmlFor="cg-nome" className="font-semibold">Nome</label>
          <input id="cg-nome" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="cg-end" className="font-semibold">Endereço</label>
          <input id="cg-end" required maxLength={160} value={location} onChange={(e) => setLocation(e.target.value)} className={input} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="cg-pastor" className="font-semibold">Pastor local</label>
          <input id="cg-pastor" required maxLength={80} value={pastorName} onChange={(e) => setPastorName(e.target.value)} className={input} />
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
            {editId ? "Salvar alterações" : "Cadastrar"}
          </button>
          {editId && (
            <button type="button" onClick={reset} className="btn-secondary">Cancelar</button>
          )}
        </div>
      </form>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      <ul className="mt-6 flex flex-col gap-3">
        {items.map((c) => (
          <li key={c.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-bold">{c.name}</p>
              <p>{c.location}</p>
              <p>Pastor: {c.pastorName}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => startEdit(c)} className="btn-secondary">Editar</button>
              <button type="button" onClick={() => onDelete(c)} className="btn-danger">Excluir</button>
            </div>
          </li>
        ))}
        {items.length === 0 && <li>Nenhuma congregação cadastrada.</li>}
      </ul>
    </div>
  );
}

export default function CongregacoesAdminPage() {
  return (
    <AdminGuard adminOnly>
      <Manager />
    </AdminGuard>
  );
}
