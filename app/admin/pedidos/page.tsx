"use client";

import { useCallback, useEffect, useState } from "react";
import AdminGuard from "@/components/AdminGuard";
import { deletePrayer, friendlyError, listPrayers } from "@/lib/data";
import type { PrayerRequest } from "@/lib/types";

function formatDate(d: Date | null): string {
  if (!d) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function List() {
  const [items, setItems] = useState<PrayerRequest[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      setItems(await listPrayers());
    } catch (e) {
      setErr(friendlyError(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function onDelete(id: string) {
    if (!window.confirm("Tem certeza que deseja excluir?")) return;
    setMsg("");
    setErr("");
    try {
      await deletePrayer(id);
      setMsg("Pedido excluído.");
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Pedidos de oração</h1>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      <ul className="mt-6 flex flex-col gap-3">
        {items.map((p) => (
          <li key={p.id} className="card flex flex-wrap items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{formatDate(p.createdAt)}</p>
              <p className="whitespace-pre-wrap break-words">{p.message}</p>
            </div>
            <button type="button" onClick={() => onDelete(p.id)} className="btn-danger">Excluir</button>
          </li>
        ))}
        {items.length === 0 && !err && <li>Nenhum pedido de oração.</li>}
      </ul>
    </div>
  );
}

export default function PedidosAdminPage() {
  return (
    <AdminGuard adminOnly>
      <List />
    </AdminGuard>
  );
}
