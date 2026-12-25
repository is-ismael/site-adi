"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { friendlyError, requestPasswordHelp, sendPasswordReset, signIn } from "@/lib/data";
import PasswordInput from "@/components/PasswordInput";
import { useAuth } from "@/components/AuthProvider";
import { EMAIL_KEY, EXPIRED_KEY, readStored } from "@/lib/session";
import { SHOW_MENU_EVENT } from "@/lib/menu";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [mode, setMode] = useState<"login" | "email" | "ajuda">("login");
  const [message, setMessage] = useState("");
  const { loading } = useAuth();

  // Lido depois de montar (o HTML é estático) e depois de o acesso vencido ser encerrado.
  useEffect(() => {
    if (loading) return;
    const saved = readStored(EMAIL_KEY);
    /* eslint-disable react-hooks/set-state-in-effect */
    if (saved) setEmail((v) => v || saved);
    if (readStored(EXPIRED_KEY)) setInfo("Por segurança, o acesso vale por 12 horas. Digite sua senha para continuar.");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [loading]);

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
        setInfo("Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha. Se não chegar em alguns minutos, olhe a caixa de spam (lixo eletrônico).");
      } else {
        await requestPasswordHelp(email, message);
        setInfo("Pedido enviado. O administrador vai entrar em contato.");
        setMessage("");
      }
    } catch (err) {
      if (mode === "email") setInfo("Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha. Se não chegar em alguns minutos, olhe a caixa de spam (lixo eletrônico).");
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
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-brand">
          <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="8" r="4" />
            <path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 4.5a4 4 0 0 1 0 7M18 14.5a6 6 0 0 1 4 5.5v1" />
          </svg>
        </span>
        <h1 className="text-3xl font-bold leading-tight">Área de acesso para líderes</h1>
        <p className="text-base text-slate-600">Que bom ter você aqui! Entre para cuidar do calendário e dos avisos.</p>
      </div>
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
      {/* "new-password" pede ao navegador para não preencher a senha salva: só o e-mail vem pronto. */}
      <PasswordInput
        id="login-senha"
        name="senha-acesso"
        label="Senha"
        autoComplete="new-password"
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
      <div className="flex flex-col items-center gap-3 border-t border-line pt-4 text-center">
        <p className="text-base text-slate-700">
          Está nos visitando? Não precisa entrar: o calendário, as congregações e os pedidos de oração estão no menu, no alto da página.
        </p>
        <button type="button" onClick={() => window.dispatchEvent(new Event(SHOW_MENU_EVENT))} className="btn-secondary gap-2">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          <span className="lg:hidden">Abrir o menu</span>
          <span className="hidden lg:inline">Ver onde fica o menu</span>
        </button>
      </div>
    </form>
  );
}
