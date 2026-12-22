"use client";

import { useCallback, useEffect, useState } from "react";
import AdminGuard from "@/components/AdminGuard";
import { useAuth } from "@/components/AuthProvider";
import StateActions, { HiddenBadge, STATE_MSG } from "@/components/StateActions";
import { friendlyError, listPrayers, markPrayerRead, setItemState } from "@/lib/data";
import type { ItemState, PrayerRequest } from "@/lib/types";

function formatDate(d: Date | null): string {
  if (!d) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function List() {
  const { profile } = useAuth();
  const [items, setItems] = useState<PrayerRequest[]>([]);
  const [showHidden, setShowHidden] = useState(false);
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

  async function run(action: () => Promise<void>, ok: string) {
    setMsg("");
    setErr("");
    try {
      await action();
      setMsg(ok);
    } catch (e) {
      setErr(friendlyError(e));
    }
    await load();
  }

  const shown = items.filter((p) => showHidden || p.state !== "hidden");
  const unread = items.filter((p) => !p.state && !p.readByName).length;

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Pedidos de oração</h1>
      <p className="mt-2">{unread === 0 ? "Nenhum pedido sem ler." : unread === 1 ? "1 pedido ainda não lido." : `${unread} pedidos ainda não lidos.`}</p>
      <label className="mt-2 flex min-h-11 items-center gap-2 font-semibold">
        <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} className="h-5 w-5" />
        Mostrar ocultos
      </label>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {shown.map((p) => (
          <li key={p.id} className={`card flex flex-wrap items-start justify-between gap-3 p-4 ${p.readByName ? "" : "border-l-8 border-l-violet-600"}`}>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {formatDate(p.createdAt)} <HiddenBadge state={p.state} by={p.stateByName} />
              </p>
              <p className="whitespace-pre-wrap break-words">{p.message}</p>
              <p className="mt-1 text-sm">
                {p.readByName ? <>✓ Lido por <strong>{p.readByName}</strong>{p.readAt ? ` em ${formatDate(p.readAt)}` : ""}</> : "Ainda não lido"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!p.readByName && (
                <button type="button" onClick={() => profile && run(() => markPrayerRead(p.id, profile), "Marcado como lido.")} className="btn-publish">
                  Marcar como lido
                </button>
              )}
              <StateActions
                state={p.state}
                name="este pedido"
                onChange={(s: ItemState) => profile && run(() => setItemState("prayers", p.id, s, profile), STATE_MSG[s])}
              />
            </div>
          </li>
        ))}
        {shown.length === 0 && !err && <li>Nenhum pedido de oração.</li>}
      </ul>
    </div>
  );
}

export default function PedidosAdminPage() {
  return (
    <AdminGuard need="admin">
      <List />
    </AdminGuard>
  );
}
