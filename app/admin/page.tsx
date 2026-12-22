"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminGuard from "@/components/AdminGuard";
import { signOutUser, useAuth } from "@/components/AuthProvider";
import { friendlyError, sendPasswordReset, updateMyNickname } from "@/lib/data";
import { ROLE_LABEL, isAdmin, isEditor } from "@/lib/permissions";
import { deptLabel } from "@/lib/departments";

function Panel() {
  const { profile, refreshProfile } = useAuth();
  const router = useRouter();
  const [nickname, setNickname] = useState(profile?.nickname ?? "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  if (!profile) return null;
  const admin = isAdmin(profile);
  const editor = isEditor(profile);

  const cards = [
    { href: "/calendario", title: "Eventos", text: "Cadastre e edite eventos no calendário.", show: true },
    { href: "/admin/avisos", title: "Avisos", text: "Publique avisos no mural da página inicial.", show: true },
    { href: "/admin/albuns", title: "Álbuns de fotos", text: "Escolha os álbuns do Google Fotos da página inicial.", show: editor },
    { href: "/admin/congregacoes", title: "Congregações", text: "Gerencie as congregações.", show: admin },
    { href: "/admin/pedidos", title: "Pedidos de oração", text: "Leia os pedidos recebidos.", show: admin },
    { href: "/admin/usuarios", title: "Usuários", text: "Crie e gerencie contas de acesso.", show: admin },
    { href: "/admin/metricas", title: "Métricas", text: "Veja os acessos ao site.", show: admin },
  ].filter((c) => c.show);

  async function changePassword() {
    setMsg("");
    setErr("");
    try {
      await sendPasswordReset(profile!.email);
      setMsg("Enviamos um e-mail para você criar uma nova senha.");
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  async function saveNickname(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    setSaving(true);
    try {
      await updateMyNickname(profile!.uid, nickname);
      await refreshProfile();
      setMsg("Apelido salvo.");
    } catch (e2) {
      setErr(friendlyError(e2));
    }
    setSaving(false);
  }

  async function logout() {
    await signOutUser();
    router.push("/");
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Olá, {profile.name}</h1>
      <p className="mt-2">
        Perfil: {ROLE_LABEL[profile.role]}
        {profile.department ? ` · Departamento: ${deptLabel(profile.department)}` : ""}
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="card block p-5 hover:brightness-105">
            <h2 className="text-xl font-bold">{c.title}</h2>
            <p className="mt-1">{c.text}</p>
          </Link>
        ))}
      </div>
      <form onSubmit={saveNickname} className="card mt-6 flex flex-col gap-2 p-5">
        <label htmlFor="apelido" className="text-xl font-bold">Seu apelido</label>
        <p id="apelido-ajuda" className="text-sm">
          É o que aparece quando você marca um pedido como lido, oculta ou cria algo. Sem apelido, aparece o seu nome.
        </p>
        <div className="flex flex-wrap gap-2">
          <input id="apelido" aria-describedby="apelido-ajuda" maxLength={40} value={nickname} onChange={(e) => setNickname(e.target.value)} className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-line px-3" />
          <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">Salvar apelido</button>
        </div>
      </form>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={changePassword} className="btn-secondary">Alterar minha senha</button>
        <button type="button" onClick={logout} className="btn-danger">Sair</button>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <AdminGuard>
      <Panel />
    </AdminGuard>
  );
}
