"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { bootstrapAdmin, friendlyError, isBootstrapped } from "@/lib/data";
import PasswordInput from "@/components/PasswordInput";

export default function PrimeiroAcessoPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "open" | "done">("loading");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    isBootstrapped()
      .then((b) => setStatus(b ? "done" : "open"))
      .catch((e) => {
        setError(friendlyError(e));
        setStatus("done");
      });
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("As senhas não conferem.");
      return;
    }
    setBusy(true);
    try {
      await bootstrapAdmin({ name, email, password });
      router.push("/admin");
    } catch (err) {
      setError(friendlyError(err));
      setBusy(false);
    }
  }

  const input = "rounded-[10px] border border-line px-3";

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <div className="card mx-auto flex max-w-md flex-col gap-4 p-6">
        <h1 className="text-2xl font-bold">Primeiro acesso</h1>
        {status === "loading" && <p>Carregando...</p>}
        {status === "done" && (
          <p role={error ? "alert" : undefined} className={error ? "font-semibold text-red-700" : ""}>
            {error || "O site já foi configurado. Use a página de Login."}
          </p>
        )}
        {status === "open" && (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <p>Crie o primeiro Administrador do site.</p>
            <div className="flex flex-col gap-1">
              <label htmlFor="pa-nome" className="font-semibold">Nome</label>
              <input id="pa-nome" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={input} />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="pa-email" className="font-semibold">E-mail</label>
              <input id="pa-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
            </div>
            <PasswordInput id="pa-senha" label="Senha (mínimo 8 caracteres)" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <PasswordInput id="pa-confirma" label="Confirmar senha" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
            <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
              {busy ? "Criando..." : "Criar Administrador"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
