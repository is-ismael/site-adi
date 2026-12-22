"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminGuard from "@/components/AdminGuard";
import { useAuth } from "@/components/AuthProvider";
import { scrollToId } from "@/lib/scroll";
import LocationPicker from "@/components/LocationPicker";
import { friendlyError, geocodeAddress, listCongregations, setItemState, saveCongregation } from "@/lib/data";
import StateActions, { HiddenBadge, STATE_MSG } from "@/components/StateActions";
import { WEEKDAY_NAMES, type Congregation, type ItemState, type ServiceTime } from "@/lib/types";

const input = "rounded-[10px] border border-line px-3";

function Manager() {
  const { user, profile } = useAuth();
  const [items, setItems] = useState<Congregation[]>([]);
  const [editId, setEditId] = useState<string | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [pastorName, setPastorName] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [services, setServices] = useState<ServiceTime[]>([]);
  const [geoMsg, setGeoMsg] = useState("");
  const [locating, setLocating] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await listCongregations(true));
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
    setName("");
    setLocation("");
    setPastorName("");
    setLat(null);
    setLng(null);
    setServices([]);
    setGeoMsg("");
  }

  function startEdit(c: Congregation) {
    scrollToId("area-form");
    setEditId(c.id);
    setName(c.name);
    setLocation(c.location);
    setPastorName(c.pastorName);
    setLat(c.lat);
    setLng(c.lng);
    setServices(c.services);
    setGeoMsg("");
    setMsg("");
    setErr("");
  }

  async function onLocate() {
    setGeoMsg("");
    if (!location.trim()) {
      setGeoMsg("Digite o endereço primeiro.");
      return;
    }
    setLocating(true);
    try {
      const pos = await geocodeAddress(location);
      if (pos) {
        setLat(pos.lat);
        setLng(pos.lng);
        setGeoMsg("Endereço localizado. Arraste o pin para ajustar o ponto exato.");
      } else {
        setGeoMsg("Endereço não encontrado. Arraste o pin até o local.");
      }
    } catch {
      setGeoMsg("Endereço não encontrado. Arraste o pin até o local.");
    }
    setLocating(false);
  }

  function updateService(i: number, patch: Partial<ServiceTime>) {
    setServices((list) => list.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setMsg("");
    setErr("");
    if (services.some((s) => !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(s.time))) {
      setErr("Informe o horário de cada culto.");
      return;
    }
    setBusy(true);
    try {
      await saveCongregation({ name, location, pastorName, lat, lng, services }, user.uid, editId);
      setMsg(editId ? "Congregação atualizada." : "Congregação cadastrada.");
      reset();
      scrollToId("area-form");
      await load();
    } catch (e2) {
      setErr(friendlyError(e2));
    }
    setBusy(false);
  }

  async function onState(c: Congregation, s: ItemState) {
    if (!profile) return;
    setMsg("");
    setErr("");
    try {
      await setItemState("congregations", c.id, s, profile);
      if (editId === c.id && s === "deleted") reset();
      setMsg(STATE_MSG[s]);
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Congregações</h1>
      <div id="area-form" className="mt-6 scroll-mt-20">
        {!formOpen && !editId ? (
          <button type="button" onClick={() => { setFormOpen(true); setMsg(""); setErr(""); }} className="btn-primary">+ Adicionar congregação</button>
        ) : (
      <form onSubmit={onSubmit} className="card flex flex-col gap-4 p-5">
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
        <div className="flex flex-col gap-2">
          <p className="font-semibold">Localização no mapa</p>
          <div>
            <button type="button" onClick={onLocate} disabled={locating} className="btn-secondary disabled:opacity-60">
              {locating ? "Procurando..." : "Localizar endereço"}
            </button>
          </div>
          {geoMsg && <p role="status">{geoMsg}</p>}
          <LocationPicker
            lat={lat}
            lng={lng}
            onChange={(a, b) => {
              setLat(a);
              setLng(b);
            }}
          />
          <p className="text-sm">Toque no mapa ou arraste o pin para marcar o ponto exato.</p>
        </div>
        <div className="flex flex-col gap-2">
          <p className="font-semibold">Horários de culto</p>
          {services.map((s, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <div className="flex flex-col gap-1">
                <label htmlFor={`sv-dia-${i}`} className="text-sm">Dia</label>
                <select
                  id={`sv-dia-${i}`}
                  value={s.day}
                  onChange={(e) => updateService(i, { day: e.target.value as ServiceTime["day"] })}
                  className={`${input} min-h-11`}
                >
                  {WEEKDAY_NAMES.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={`sv-hora-${i}`} className="text-sm">Horário</label>
                <input
                  id={`sv-hora-${i}`}
                  type="time"
                  required
                  value={s.time}
                  onChange={(e) => updateService(i, { time: e.target.value })}
                  className={`${input} min-h-11`}
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <label htmlFor={`sv-desc-${i}`} className="text-sm">Descrição (opcional)</label>
                <input
                  id={`sv-desc-${i}`}
                  maxLength={60}
                  value={s.label}
                  onChange={(e) => updateService(i, { label: e.target.value })}
                  className={`${input} min-h-11`}
                />
              </div>
              <button type="button" onClick={() => setServices((l) => l.filter((_, idx) => idx !== i))} className="btn-danger">
                Remover
              </button>
            </div>
          ))}
          {services.length < 10 && (
            <div>
              <button
                type="button"
                onClick={() => setServices((l) => [...l, { day: "Domingo", time: "19:00", label: "" }])}
                className="btn-secondary"
              >
                + Adicionar horário
              </button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
            {editId ? "Salvar alterações" : "Cadastrar"}
          </button>
          <button type="button" onClick={reset} className="btn-secondary">Cancelar</button>
        </div>
      </form>
        )}
      </div>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      <ul className="mt-6 flex flex-col gap-3">
        {items.map((c) => (
          <li key={c.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-bold">{c.name} <HiddenBadge state={c.state} by={c.stateByName} /></p>
              <p>{c.location}</p>
              <p>Pastor: {c.pastorName}</p>
              {c.services.map((s, i) => (
                <p key={i} className="text-sm">
                  {s.day} · {s.time}{s.label ? ` · ${s.label}` : ""}
                </p>
              ))}
              {c.lat === null && <p className="text-sm">Sem localização no mapa.</p>}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => startEdit(c)} className="btn-secondary">Editar</button>
              <StateActions state={c.state} name={`a congregação "${c.name}"`} onChange={(s) => onState(c, s)} />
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
    <AdminGuard need="admin">
      <Manager />
    </AdminGuard>
  );
}
