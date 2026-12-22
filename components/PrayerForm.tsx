"use client";

import { useState, type FormEvent } from "react";
import { sendPrayer } from "../lib/data";

type Feedback = { tipo: "sucesso" | "erro"; texto: string };

export default function PrayerForm() {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;

    const mensagem = texto.trim();
    if (mensagem.length < 5) {
      setFeedback({ tipo: "erro", texto: "Escreva pelo menos 5 caracteres." });
      return;
    }

    setEnviando(true);
    setFeedback(null);
    try {
      await sendPrayer(mensagem);
      setTexto("");
      setFeedback({ tipo: "sucesso", texto: "Pedido enviado com sucesso. Vamos orar por você." });
    } catch {
      setFeedback({ tipo: "erro", texto: "Não foi possível enviar. Tente novamente." });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="pedido-texto" className="text-base font-semibold">
          Seu pedido
        </label>
        <textarea
          id="pedido-texto"
          rows={6}
          placeholder="Ex.: Peço oração pela saúde da minha família..."
          maxLength={2000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="w-full rounded-[10px] border border-line bg-white px-3 py-2 text-base"
        />
      </div>

      <button type="submit" disabled={enviando} className="btn-primary w-full disabled:opacity-60 sm:w-auto">
        {enviando ? "Enviando..." : "Enviar pedido"}
      </button>

      <p
        role="status"
        aria-live="polite"
        className={`min-h-6 text-base font-semibold ${feedback?.tipo === "erro" ? "text-red-700" : "text-green-700"}`}
      >
        {feedback?.texto}
      </p>
    </form>
  );
}
