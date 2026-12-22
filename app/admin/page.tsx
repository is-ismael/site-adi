"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminGuard from "@/components/AdminGuard";
import { signOutUser, useAuth } from "@/components/AuthProvider";
import { ROLE_LABEL, isAdmin, isEditor } from "@/lib/permissions";
import { deptLabel } from "@/lib/departments";

function Panel() {
  const { profile } = useAuth();
  const router = useRouter();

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
    { href: "/admin/perfil", title: "Meu Perfil", text: "Mude o seu apelido e a sua senha.", show: true },
  ].filter((c) => c.show);

  async function logout() {
    await signOutUser();
    router.push("/");
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Olá, {profile.nickname || profile.name}</h1>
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
      <div className="mt-6 flex flex-wrap gap-3">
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
