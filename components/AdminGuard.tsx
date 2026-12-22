"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { friendlyError, refreshVerification, resendVerification } from "@/lib/data";
import { isAdmin, isEditor } from "@/lib/permissions";

function ConfirmEmail({ email, onVerified }: { email: string; onVerified: () => void }) {
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function resend() {
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      await resendVerification();
      setMsg("E-mail reenviado. Confira também a caixa de spam.");
    } catch (e) {
      setErr(friendlyError(e));
    }
    setBusy(false);
  }

  async function check() {
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      if (await refreshVerification()) onVerified();
      else setErr("Ainda não encontramos a confirmação. Clique no link do e-mail e tente de novo.");
    } catch (e) {
      setErr(friendlyError(e));
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <div className="card mx-auto flex max-w-md flex-col gap-4 p-6">
        <h1 className="text-2xl font-bold">Confirme seu e-mail</h1>
        <p>Enviamos um link para <strong className="break-all">{email}</strong>. Clique nele para ativar seu acesso.</p>
        <p className="text-sm">Não achou? Olhe a caixa de spam (lixo eletrônico) e marque a mensagem como &quot;Não é spam&quot;. O remetente é noreply@adi-missao-site.firebaseapp.com.</p>
        {msg && <p role="status" className="font-semibold text-green-700">{msg}</p>}
        {err && <p role="alert" className="font-semibold text-red-700">{err}</p>}
        <button type="button" onClick={resend} disabled={busy} className="btn-secondary disabled:opacity-60">Reenviar e-mail</button>
        <button type="button" onClick={check} disabled={busy} className="btn-primary disabled:opacity-60">Já confirmei</button>
      </div>
    </div>
  );
}

/** need: "editor" = Master, Administrador ou Mídia; "admin" = Master ou Administrador. */
export default function AdminGuard({ need, children }: { need?: "admin" | "editor"; children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(false);

  const blocked = !!need && !(need === "admin" ? isAdmin : isEditor)(profile);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (profile && blocked) router.replace("/admin");
  }, [loading, user, profile, blocked, router]);

  if (loading) return <p className="p-6 text-center">Carregando...</p>;
  if (!user) return null;
  if (!user.emailVerified && !confirmed) {
    return <ConfirmEmail email={user.email ?? ""} onVerified={() => setConfirmed(true)} />;
  }
  if (!profile || !profile.active) return <p className="p-6 text-center" role="alert">Sua conta não tem acesso ao painel.</p>;
  if (blocked) return null;
  return <>{children}</>;
}
