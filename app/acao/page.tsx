"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { applyEmailVerification, checkResetCode, confirmNewPassword, friendlyError } from "@/lib/data";

const input = "rounded-[10px] border border-line px-3";

function AcaoContent() {
  const router = useRouter();
  const params = useSearchParams();
  const mode = params.get("mode") ?? "";
  const code = params.get("oobCode") ?? "";
  const known = (mode === "verifyEmail" || mode === "resetPassword") && code !== "";
  const [status, setStatus] = useState<"loading" | "ready" | "done" | "error">(known ? "loading" : "error");
  const [error, setError] = useState(known ? "" : "Link não reconhecido.");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!known) return;
    let alive = true;
    if (mode === "verifyEmail") {
      applyEmailVerification(code)
        .then(() => alive && setStatus("done"))
        .catch((e) => {
          if (!alive) return;
          setError(friendlyError(e));
          setStatus("error");
        });
    } else {
      checkResetCode(code)
        .then((m) => {
          if (!alive) return;
          setEmail(m);
          setStatus("ready");
        })
        .catch((e) => {
          if (!alive) return;
          setError(friendlyError(e));
          setStatus("error");
        });
    }
    return () => {
      alive = false;
    };
  }, [known, mode, code]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("As senhas não são iguais.");
      return;
    }
    setBusy(true);
    try {
      await confirmNewPassword(code, password);
      setStatus("done");
    } catch (err) {
      setError(friendlyError(err));
    }
    setBusy(false);
  }

  return (
    <div className="card mx-auto flex max-w-md flex-col gap-4 p-6">
      {status === "loading" && <p>Carregando...</p>}
      {status === "error" && (
        <p role="alert" className="font-semibold text-red-700">{error}</p>
      )}
      {status === "done" && mode === "verifyEmail" && (
        <>
          <p role="status" className="font-semibold text-green-700">
            E-mail confirmado! Agora você já pode entrar no painel.
          </p>
          <button type="button" onClick={() => router.push("/admin")} className="btn-primary">Ir para o painel</button>
        </>
      )}
      {status === "done" && mode === "resetPassword" && (
        <>
          <p role="status" className="font-semibold text-green-700">Senha alterada! Entre com a nova senha.</p>
          <button type="button" onClick={() => router.push("/login")} className="btn-primary">Ir para o login</button>
        </>
      )}
      {status === "ready" && (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold">Nova senha</h1>
          <p>Conta: {email}</p>
          <div className="flex flex-col gap-1">
            <label htmlFor="ac-senha" className="font-semibold">Nova senha</label>
            <input id="ac-senha" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="ac-confirma" className="font-semibold">Confirmar senha</label>
            <input id="ac-confirma" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
          </div>
          {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
            {busy ? "Salvando..." : "Salvar nova senha"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function AcaoPage() {
  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <Suspense fallback={<p className="text-center">Carregando...</p>}>
        <AcaoContent />
      </Suspense>
    </div>
  );
}
