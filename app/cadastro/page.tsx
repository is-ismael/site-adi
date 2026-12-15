"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { friendlyError, getInvite, isInviteUsable, registerWithInvite } from "@/lib/data";
import type { Invite } from "@/lib/types";

const input = "rounded-[10px] border border-line px-3";

function CadastroForm() {
  const router = useRouter();
  const id = useSearchParams().get("convite") ?? "";
  const [status, setStatus] = useState<"loading" | "ok" | "invalid">("loading");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneEmail, setDoneEmail] = useState("");

  useEffect(() => {
    let alive = true;
    getInvite(id)
      .then((i) => {
        if (!alive) return;
        if (isInviteUsable(i)) {
          setInvite(i);
          setStatus("ok");
        } else setStatus("invalid");
      })
      .catch(() => alive && setStatus("invalid"));
    return () => {
      alive = false;
    };
  }, [id]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("As senhas não são iguais.");
      return;
    }
    setBusy(true);
    try {
      await registerWithInvite(id, { name, email, password });
      setDoneEmail(email.trim());
    } catch (err) {
      setError(friendlyError(err));
    }
    setBusy(false);
  }

  const title = invite?.role === "admin" ? "Administrador" : `Líder do departamento ${invite?.department ?? ""}`;

  return (
    <div className="card mx-auto flex max-w-md flex-col gap-4 p-6">
      {status === "loading" && <p>Carregando...</p>}
      {status === "invalid" && (
        <p role="alert" className="font-semibold text-red-700">
          Este link de cadastro não é válido. Peça um novo ao administrador.
        </p>
      )}
      {status === "ok" && doneEmail && (
        <>
          <p role="status" className="font-semibold text-green-700">
            Conta criada! Enviamos um link para {doneEmail}. Clique nele para ativar seu acesso.
          </p>
          <button type="button" onClick={() => router.push("/admin")} className="btn-primary">Ir para o painel</button>
        </>
      )}
      {status === "ok" && !doneEmail && (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold">Cadastro de {title}</h1>
          <div className="flex flex-col gap-1">
            <label htmlFor="ca-nome" className="font-semibold">Nome</label>
            <input id="ca-nome" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={input} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="ca-email" className="font-semibold">E-mail</label>
            <input id="ca-email" type="email" required maxLength={160} autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="ca-senha" className="font-semibold">Senha (mínimo 8 caracteres)</label>
            <input id="ca-senha" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="ca-confirma" className="font-semibold">Confirmar senha</label>
            <input id="ca-confirma" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
          </div>
          {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
            {busy ? "Criando..." : "Criar conta"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function CadastroPage() {
  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <Suspense fallback={<p className="text-center">Carregando...</p>}>
        <CadastroForm />
      </Suspense>
    </div>
  );
}
