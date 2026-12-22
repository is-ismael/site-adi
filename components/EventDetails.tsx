"use client";

import { useState } from "react";
import LiveIcon from "./LiveIcon";
import Modal from "./Modal";
import { useAuth } from "./AuthProvider";
import { canManageDepartment } from "@/lib/permissions";
import { deleteEvent, friendlyError } from "@/lib/data";
import { formatDateBR } from "@/lib/dates";
import { deptLabel } from "@/lib/departments";
import type { EventItem } from "@/lib/types";

interface Props {
  event: EventItem | null;
  onClose: () => void;
  onEdit: (e: EventItem) => void;
  onDeleted: (e: EventItem) => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-bold text-slate-500">{label}</dt>
      <dd className="break-words text-base text-slate-800">{children}</dd>
    </div>
  );
}

export default function EventDetails({ event, onClose, onEdit, onDeleted }: Props) {
  const { profile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function close() {
    setError("");
    onClose();
  }

  async function remove() {
    if (!event) return;
    if (!window.confirm("Tem certeza que deseja excluir?")) return;
    setBusy(true);
    setError("");
    try {
      await deleteEvent(event.id);
      onDeleted(event);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  const canManage = !!event && canManageDepartment(profile, event.department);
  const btn = "min-h-11 rounded-[10px] px-4 text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

  return (
    <Modal
      open={!!event}
      title="Detalhes do Evento"
      hint="Pressione ESC para fechar"
      onClose={close}
      footer={
        event && (
          <div className="flex flex-col gap-2 lg:flex-row lg:justify-end">
            {canManage && (
              <>
                <button type="button" disabled={busy} onClick={() => onEdit(event)} className={`${btn} bg-blue-600 text-white disabled:opacity-60`}>
                  Editar
                </button>
                <button type="button" disabled={busy} onClick={remove} className={`${btn} bg-red-50 text-red-700 disabled:opacity-60`}>
                  {busy ? "Removendo..." : "Remover"}
                </button>
              </>
            )}
            <button type="button" onClick={close} className={`${btn} w-full border border-slate-300 bg-white text-slate-800 lg:w-auto`}>
              Fechar
            </button>
          </div>
        )
      }
    >
      {event && (
        <div className="flex flex-col gap-3">
          <h3 className="break-words text-xl font-bold text-slate-900">{event.title}</h3>
          <dl className="flex flex-col gap-3">
          <Field label="Departamento">
            {deptLabel(event.department)}
            {event.sede && " · Sede"}
          </Field>
          <Field label="Local">{event.location}</Field>
          <Field label="Data">{formatDateBR(event.date)}</Field>
          <Field label="Horário">{event.time || "A confirmar"}</Field>
          {event.live && (
            <Field label="Transmissão">
              <LiveIcon decorative className="mr-1.5 inline-block h-4 w-4 align-[-2px]" />
              Ao vivo no YouTube
            </Field>
          )}
          <Field label="Descrição">
            <span className="whitespace-pre-wrap">{event.description || "Sem descrição."}</span>
          </Field>
          </dl>
          {error && (
            <p role="alert" className="text-sm font-bold text-red-700">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
