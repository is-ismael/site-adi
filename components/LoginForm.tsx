"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { friendlyError, sendPasswordReset, signIn } from "@/lib/data";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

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

  async function onForgot() {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Informe o e-mail para redefinir a senha.");
      return;
    }
    try {
      await sendPasswordReset(email);
    } catch {
      // Resposta neutra: não revela se o e-mail existe.
    }
    setInfo("Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.");
  }

  return (
    <form onSubmit={onSubmit} className="card mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-bold">Login</h1>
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
      <div className="flex flex-col gap-1">
        <label htmlFor="login-senha" className="font-semibold">Senha</label>
        <input
          id="login-senha"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-[10px] border border-line px-3"
        />
      </div>
      {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
      {info && <p role="status" className="font-semibold text-green-700">{info}</p>}
      <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
        {busy ? "Entrando..." : "Entrar"}
      </button>
      <button type="button" onClick={onForgot} className="min-h-11 text-brand underline">
        Esqueci minha senha
      </button>
    </form>
  );
}
