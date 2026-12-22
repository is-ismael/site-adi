"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { friendlyError, listCongregations } from "../../lib/data";
import type { Congregation } from "../../lib/types";
import CongregationMap, { type CongregationMapHandle } from "../../components/CongregationMap";

function norm(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = (x: number) => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Link de rota: sempre pelo endereço escrito, nunca pelas coordenadas (§2.2, RN09). */
function linkRota(c: Congregation): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.location)}`;
}

function IconePin() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function IconeRota() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <polygon points="3 11 22 2 13 21 11 13 3 11" />
    </svg>
  );
}

const BOTAO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-3 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

function Conteudo() {
  const params = useSearchParams();
  const perto = params.get("perto") === "1";
  const [itens, setItens] = useState<Congregation[] | null>(null);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [geoErro, setGeoErro] = useState("");
  const [buscando, setBuscando] = useState(false);
  const mapaRef = useRef<CongregationMapHandle>(null);
  const pediuRef = useRef(false);

  useEffect(() => {
    let ativo = true;
    listCongregations()
      .then((lista) => {
        if (ativo) setItens(lista);
      })
      .catch((e) => {
        if (ativo) setErro(friendlyError(e));
      });
    return () => {
      ativo = false;
    };
  }, []);

  const pedirLocalizacao = useCallback(() => {
    setGeoErro("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoErro("Não foi possível obter sua localização. Veja a lista abaixo.");
      return;
    }
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setUserPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setBuscando(false);
      },
      () => {
        setGeoErro("Não foi possível obter sua localização. Veja a lista abaixo.");
        setBuscando(false);
      },
      { timeout: 10000 },
    );
  }, []);

  useEffect(() => {
    if (perto && !pediuRef.current) {
      pediuRef.current = true;
      pedirLocalizacao();
    }
  }, [perto, pedirLocalizacao]);

  const lista = useMemo(() => {
    const q = norm(busca.trim());
    const base = (itens ?? [])
      .filter((c) => !q || norm(c.name).includes(q) || norm(c.location).includes(q) || norm(c.pastorName).includes(q))
      .map((c) => ({
        c,
        km: userPos && c.lat !== null && c.lng !== null ? haversineKm(userPos, { lat: c.lat, lng: c.lng }) : null,
      }));
    base.sort((a, b) => {
      // Com localização do visitante: ordem por distância (Templo Sede entra na mesma regra).
      if (userPos) {
        if (a.km !== null && b.km !== null && a.km !== b.km) return a.km - b.km;
        if (a.km !== null && b.km === null) return -1;
        if (a.km === null && b.km !== null) return 1;
      }
      // Sem localização: Templo Sede primeiro, depois alfabética pt-BR.
      const sedeA = a.c.name.startsWith("Templo Sede") ? 0 : 1;
      const sedeB = b.c.name.startsWith("Templo Sede") ? 0 : 1;
      if (sedeA !== sedeB) return sedeA - sedeB;
      return a.c.name.localeCompare(b.c.name, "pt-BR");
    });
    return base;
  }, [itens, busca, userPos]);

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="font-title text-3xl font-bold md:text-4xl">Congregações</h1>
      <p className="mt-2 text-base">
        Encontre a congregação mais perto de você, com endereço e horários de culto.
      </p>

      {erro ? (
        <p role="alert" className="mt-8 text-base font-semibold text-red-700">
          {erro}
        </p>
      ) : itens === null ? (
        <p role="status" className="mt-8 text-base">
          Carregando...
        </p>
      ) : itens.length === 0 ? (
        <p role="status" className="mt-8 text-base">
          Nenhuma congregação cadastrada ainda.
        </p>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={pedirLocalizacao}
              disabled={buscando}
              className="min-h-11 rounded-[10px] bg-navy px-5 text-base font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-60"
            >
              {buscando ? "Buscando..." : "Usar minha localização"}
            </button>
            {geoErro && (
              <p role="alert" className="text-base font-semibold text-red-700">
                {geoErro}
              </p>
            )}
          </div>

          <div id="mapa-cong" className="mt-4">
            <CongregationMap ref={mapaRef} congregations={itens} userPos={userPos} />
          </div>

          <div className="mt-8">
            <label htmlFor="busca-cong" className="block text-base font-semibold">
              Buscar congregação
            </label>
            <input
              id="busca-cong"
              type="search"
              placeholder="Nome, endereço ou pastor local"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-[10px] border border-line bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:max-w-md"
            />
          </div>

          {lista.length === 0 ? (
            <p role="status" className="mt-6 text-base">
              Nenhuma congregação encontrada.
            </p>
          ) : (
            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map(({ c, km }) => {
                const temLoc = c.lat !== null && c.lng !== null;
                const sede = c.name.startsWith("Templo Sede");
                return (
                  <li key={c.id} className={`card flex flex-col p-5${sede ? " sm:col-span-2" : ""}`}>
                    <h2 className="font-title text-lg font-bold">{c.name}</h2>
                    {km !== null && (
                      <p className="mt-1 text-sm font-semibold text-navy">
                        a {km.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km
                      </p>
                    )}
                    <p className="mt-3 break-words text-base">
                      <span className="font-semibold">Endereço:</span> {c.location}
                    </p>
                    <p className="mt-1 text-base">
                      <span className="font-semibold">Pastor local:</span> {c.pastorName}
                    </p>
                    <div className="mt-auto grid grid-cols-[1fr_auto] items-end gap-3 pt-4">
                      <div className="min-w-0">
                        {c.services.length > 0 ? (
                          <ul className="text-base">
                            {c.services.map((s, i) => (
                              <li key={i} className="mt-1 first:mt-0">
                                <span className="font-semibold">
                                  {s.day} · {s.time}
                                </span>
                                {s.label && <p className="text-sm break-words">{s.label}</p>}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-base text-gray-600">Horários não informados</p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        {temLoc ? (
                          <button
                            type="button"
                            onClick={() => {
                              mapaRef.current?.focusCongregation(c.id);
                              const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                              document
                                .getElementById("mapa-cong")
                                ?.scrollIntoView?.({ block: "center", behavior: suave ? "smooth" : "auto" });
                            }}
                            className={`${BOTAO} border border-line bg-white text-navy`}
                          >
                            <IconePin />
                            Ver no mapa
                          </button>
                        ) : (
                          <p className="text-sm italic">Localização não cadastrada</p>
                        )}
                        <a
                          href={linkRota(c)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${BOTAO} bg-navy text-white`}
                        >
                          <IconeRota />
                          Como chegar
                        </a>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export default function CongregacoesPage() {
  return (
    <Suspense fallback={<p role="status" className="mx-auto max-w-[1120px] px-4 py-10 text-base">Carregando...</p>}>
      <Conteudo />
    </Suspense>
  );
}
