"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { friendlyError, requestPasswordHelp, sendPasswordReset, signIn } from "@/lib/data";
import PasswordInput from "@/components/PasswordInput";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [mode, setMode] = useState<"login" | "email" | "ajuda">("login");
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      await signIn(email, password);
      router.push("/admin");
    } catch (err) {
      setError(friendlyError(err));
      setBusy(false);
    }
  }

  async function onForgot(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Informe o e-mail.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "email") {
        await sendPasswordReset(email);
        setInfo("Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.");
      } else {
        await requestPasswordHelp(email, message);
        setInfo("Pedido enviado. O administrador vai entrar em contato.");
        setMessage("");
      }
    } catch (err) {
      if (mode === "email") setInfo("Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.");
      else setError(friendlyError(err));
    }
    setBusy(false);
  }

  if (mode !== "login") {
    return (
      <form onSubmit={onForgot} className="card mx-auto flex max-w-md flex-col gap-4 p-6">
        <h1 className="text-2xl font-bold">Esqueci minha senha</h1>
        <div className="flex gap-2">
          <button type="button" onClick={() => setMode("email")} aria-pressed={mode === "email"} className={mode === "email" ? "btn-primary" : "btn-secondary"}>
            Receber link por e-mail
          </button>
          <button type="button" onClick={() => setMode("ajuda")} aria-pressed={mode === "ajuda"} className={mode === "ajuda" ? "btn-primary" : "btn-secondary"}>
            Pedir ajuda ao administrador
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="esq-email" className="font-semibold">E-mail</label>
          <input id="esq-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-[10px] border border-line px-3" />
        </div>
        {mode === "ajuda" && (
          <div className="flex flex-col gap-1">
            <label htmlFor="esq-msg" className="font-semibold">Mensagem (opcional)</label>
            <textarea id="esq-msg" rows={3} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-[10px] border border-line px-3 py-2" />
          </div>
        )}
        {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
        {info && <p role="status" className="font-semibold text-green-700">{info}</p>}
        <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
          {busy ? "Enviando..." : mode === "email" ? "Enviar link" : "Enviar pedido"}
        </button>
        <button type="button" onClick={() => { setMode("login"); setError(""); setInfo(""); }} className="min-h-11 text-brand underline">
          Voltar ao login
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-bold">Login</h1>
      <p className="flex items-center gap-3 rounded-[10px] border border-blue-200 bg-blue-50 p-3 text-slate-900">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-brand">
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <span>
          <strong className="block">Área de acesso para líderes</strong>
          <span className="text-sm">Para ver o calendário e os avisos não é preciso entrar.</span>
        </span>
      </p>
      <div className="flex flex-col gap-1">
        <label htmlFor="login-email" className="font-semibold">E-mail</label>
        <input
          id="login-email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-[10px] border border-line px-3"
        />
      </div>
      <PasswordInput
        id="login-senha"
        label="Senha"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
      {info && <p role="status" className="font-semibold text-green-700">{info}</p>}
      <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
        {busy ? "Entrando..." : "Entrar"}
      </button>
      <button type="button" onClick={() => { setMode("email"); setError(""); setInfo(""); }} className="min-h-11 text-brand underline">
        Esqueci minha senha
      </button>
    </form>
  );
}
