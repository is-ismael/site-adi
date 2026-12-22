"use client";

import { useAuth } from "./AuthProvider";
import { isMaster } from "@/lib/permissions";
import type { ItemState } from "@/lib/types";

export const STATE_MSG: Record<ItemState, string> = {
  "": "Voltou a aparecer.",
  hidden: "Ocultado. Dá para mostrar de novo quando quiser.",
  deleted: "Excluído.",
};

/** Ocultar ou mostrar de novo; só o Master também exclui. Nada sai do banco. */
export default function StateActions({
  state,
  name,
  onChange,
  disabled,
}: {
  state: ItemState;
  name: string;
  onChange: (s: ItemState) => void;
  disabled?: boolean;
}) {
  const { profile } = useAuth();

  function ask(s: ItemState) {
    const question =
      s === "hidden"
        ? `Ocultar ${name}? Sai do site, e dá para mostrar de novo depois.`
        : `Excluir ${name}? Some para todos, inclusive para você. O registro continua guardado no banco.`;
    if (!s || window.confirm(question)) onChange(s);
  }

  return (
    <>
      {state === "hidden" ? (
        <button type="button" disabled={disabled} onClick={() => ask("")} className="btn-primary disabled:opacity-60">Mostrar de novo</button>
      ) : (
        <button type="button" disabled={disabled} onClick={() => ask("hidden")} className="btn-secondary disabled:opacity-60">Ocultar</button>
      )}
      {isMaster(profile) && (
        <button type="button" disabled={disabled} onClick={() => ask("deleted")} className="btn-danger disabled:opacity-60">Excluir</button>
      )}
    </>
  );
}

/** Selo "Oculto por Fulano". */
export function HiddenBadge({ state, by }: { state: ItemState; by: string }) {
  if (state !== "hidden") return null;
  return (
    <span className="inline-block rounded-full bg-gray-200 px-3 py-1 text-sm font-semibold text-gray-900">
      Oculto{by ? ` por ${by}` : ""}
    </span>
  );
}
