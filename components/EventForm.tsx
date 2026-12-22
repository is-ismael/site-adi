"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import Modal from "./Modal";
import { useAuth } from "./AuthProvider";
import { EVENT_DEPARTMENTS, deptLabel } from "@/lib/departments";
import { friendlyError, listCongregations, saveEvent } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import type { EventDepartment, EventInput, EventItem } from "@/lib/types";

interface Props {
  open: boolean;
  event: EventItem | null; // null = novo
  onClose: () => void;
  /** Chamado após salvar; recebe o ano antigo (se edição) e o novo. */
  onSaved: (oldYear: number | null, newYear: number) => void;
}

const OTHER = "__outro__";

/** "Templo Sede" primeiro; o restante em ordem alfabética (pt-BR). */
function byTempleFirst(a: string, b: string): number {
  if (a === "Templo Sede") return b === "Templo Sede" ? 0 : -1;
  if (b === "Templo Sede") return 1;
  return a.localeCompare(b, "pt-BR");
}

const field =
  "min-h-11 w-full rounded-[10px] border border-slate-300 bg-white px-3 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:bg-slate-100";

export default function EventForm(props: Props) {
  // Remonta o formulário a cada abertura para reiniciar os campos.
  return props.open ? <FormBody key={props.event?.id ?? "novo"} {...props} /> : null;
}

function FormBody({ event, onClose, onSaved }: Props) {
  const { user, profile } = useAuth();
  const uid = useId();
  const isLeader = profile?.role === "leader";
  const [title, setTitle] = useState(event?.title ?? "");
  const [department, setDepartment] = useState<EventDepartment>(
    event?.department ?? (isLeader && profile?.department ? profile.department : "UFADI"),
  );
  const [date, setDate] = useState(event?.date ?? todayISO());
  const [time, setTime] = useState(event?.time ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [live, setLive] = useState(event?.live ?? false);
  const [sede, setSede] = useState(event?.sede ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Local: nome de congregação ou OTHER; null = carregando.
  const initialLoc = event?.location ?? "";
  const [place, setPlace] = useState<string>(initialLoc ? OTHER : "");
  const [otherText, setOtherText] = useState(initialLoc);
  const [congs, setCongs] = useState<string[] | null>(null);
  const loading = congs === null;
  const pickerOk = !loading && congs.length > 0;
  // Campo de texto aparece em "Outro" ou quando não há lista de congregações.
  const usingOther = place === OTHER || (!loading && !pickerOk);

  useEffect(() => {
    let alive = true;
    listCongregations()
      .then((l) => {
        if (!alive) return;
        const names = [...new Set(l.map((c) => c.name))].sort(byTempleFirst);
        setCongs(names);
        // Edição: se o local salvo é o nome de uma congregação, pré-seleciona.
        if (initialLoc && names.includes(initialLoc)) setPlace(initialLoc);
      })
      .catch(() => {
        if (alive) setCongs([]);
      });
    return () => {
      alive = false;
    };
  }, [initialLoc]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      setError("Seu acesso expirou. Entre novamente para salvar.");
      return;
    }
    const t = title.trim();
    const l = (usingOther ? otherText : place).trim();
    const d = description.trim();
    let msg = "";
    if (!t || t.length > 80) msg = "Informe o título (até 80 caracteres).";
    else if (!EVENT_DEPARTMENTS.includes(department)) msg = "Escolha o departamento.";
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) msg = "Informe a data.";
    else if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) msg = "Informe o horário (HH:mm) ou deixe em branco.";
    else if (!l) msg = usingOther ? "Informe o local (até 120 caracteres)." : "Escolha o local.";
    else if (l.length > 120) msg = "Informe o local (até 120 caracteres).";
    else if (d.length > 500) msg = "A descrição pode ter até 500 caracteres.";
    if (msg) {
      setError(msg);
      return;
    }
    const input: EventInput = { title: t, department, date, time, location: l, description: d, live, sede: sede && department !== "SEDE" };
    setSaving(true);
    setError("");
    try {
      await saveEvent(input, user.uid, event?.id);
      onSaved(event ? Number(event.date.slice(0, 4)) : null, Number(date.slice(0, 4)));
    } catch (err) {
      const code = typeof err === "object" && err && "code" in err ? String((err as { code: unknown }).code) : "";
      setError(
        code.includes("permission-denied")
          ? "Você não tem permissão para alterar eventos deste departamento."
          : friendlyError(err),
      );
    } finally {
      setSaving(false);
    }
  }

  const btn = "min-h-11 rounded-[10px] px-4 text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
  const label = "mb-1 block text-sm font-bold text-slate-700";

  return (
    <Modal open title={event ? "Editar evento" : "Novo evento"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
        <div>
          <label htmlFor={`${uid}-t`} className={label}>Título</label>
          <input id={`${uid}-t`} className={field} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label htmlFor={`${uid}-d`} className={label}>Departamento</label>
          <select
            id={`${uid}-d`}
            className={field}
            value={department}
            disabled={isLeader}
            onChange={(e) => setDepartment(e.target.value as EventDepartment)}
          >
            {EVENT_DEPARTMENTS.map((d) => (
              <option key={d} value={d}>{deptLabel(d)}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-dt`} className={label}>Data</label>
            <input id={`${uid}-dt`} type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label htmlFor={`${uid}-h`} className={label}>Horário (opcional)</label>
            <input id={`${uid}-h`} type="time" className={field} value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <div>
          {(loading || pickerOk) && (
            <>
              <label htmlFor={`${uid}-l`} className={label}>Local</label>
              <select
                id={`${uid}-l`}
                className={field}
                value={loading ? "" : place}
                disabled={loading}
                onChange={(e) => setPlace(e.target.value)}
              >
                {loading ? (
                  <option value="">Carregando…</option>
                ) : (
                  <>
                    {place === "" && <option value="">Selecione o local…</option>}
                    {congs.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                    <option value={OTHER}>Outro (ao ar livre, outro espaço…)</option>
                  </>
                )}
              </select>
            </>
          )}
          {!loading && usingOther && (
            <div className={pickerOk ? "mt-3" : ""}>
              <label htmlFor={`${uid}-lo`} className={label}>Qual local?</label>
              <input
                id={`${uid}-lo`}
                className={field}
                value={otherText}
                maxLength={120}
                onChange={(e) => setOtherText(e.target.value)}
              />
            </div>
          )}
        </div>
        <div>
          <label htmlFor={`${uid}-ds`} className={label}>Descrição (opcional)</label>
          <textarea
            id={`${uid}-ds`}
            className={`${field} py-2`}
            rows={4}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-base text-slate-800">
          <input type="checkbox" className="h-5 w-5 shrink-0" checked={live} onChange={(e) => setLive(e.target.checked)} />
          Vai ter transmissão ao vivo
        </label>
        {department !== "SEDE" && (
          <label className="flex min-h-11 items-center gap-3 text-base text-slate-800">
            <input type="checkbox" className="h-5 w-5 shrink-0" checked={sede} onChange={(e) => setSede(e.target.checked)} />
            Mostrar também em Sede
          </label>
        )}
        {error && (
          <p role="alert" className="text-sm font-bold text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-2 lg:flex-row lg:justify-end">
          <button type="submit" disabled={saving} className={`${btn} bg-blue-600 text-white disabled:opacity-60`}>
            {saving ? "Salvando..." : "Salvar"}
          </button>
          <button type="button" onClick={onClose} disabled={saving} className={`${btn} border border-slate-300 bg-white text-slate-800`}>
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}
