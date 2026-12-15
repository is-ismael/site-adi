"use client";

import { useEffect, useState } from "react";
import { friendlyError, listCongregations } from "../../lib/data";
import type { Congregation } from "../../lib/types";

export default function CongregacoesPage() {
  const [itens, setItens] = useState<Congregation[] | null>(null);
  const [erro, setErro] = useState("");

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

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="font-title text-3xl font-bold md:text-4xl">Congregações</h1>
      <p className="mt-2 text-base">Veja abaixo as congregações, com endereço e pastor local.</p>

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
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {itens.map((c) => (
            <li key={c.id} className="card p-5">
              <h2 className="font-title text-lg font-bold">{c.name}</h2>
              <p className="mt-3 text-base">
                <span className="font-semibold">Endereço:</span> {c.location}
              </p>
              <p className="mt-1 text-base">
                <span className="font-semibold">Pastor local:</span> {c.pastorName}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
