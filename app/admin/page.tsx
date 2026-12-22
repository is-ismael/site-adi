"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminGuard from "@/components/AdminGuard";
import { signOutUser, useAuth } from "@/components/AuthProvider";
import { ROLE_LABEL, isAdmin, isEditor } from "@/lib/permissions";
import { deptLabel } from "@/lib/departments";
import { ICONS } from "@/lib/menu";

function Panel() {
  const { profile } = useAuth();
  const router = useRouter();

  if (!profile) return null;
  const admin = isAdmin(profile);
  const editor = isEditor(profile);

  // Mesmos desenhos e cores do menu do site, quando a área é a mesma.
  const cards = [
    { href: "/calendario", title: "Eventos", text: "Cadastre e edite eventos no calendário.", show: true, icon: ICONS.calendario, bg: "#DBEAFE", cor: "#1D4ED8" },
    { href: "/admin/avisos", title: "Avisos", text: "Publique avisos no mural da página inicial.", show: true, icon: "M3 11v2a1 1 0 0 0 1 1h2l9 4V6L6 10H4a1 1 0 0 0-1 1z M18.5 9a4 4 0 0 1 0 6 M7 14l1.5 6h3L10 15.3", bg: "#FFEDD5", cor: "#C2410C" },
    { href: "/admin/albuns", title: "Álbuns de fotos", text: "Escolha os álbuns do Google Fotos da página inicial.", show: editor, icon: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M3 17l5-5 4 4 3-3 6 6 M15.5 8.5h.01", bg: "#FCE7F3", cor: "#BE185D" },
    { href: "/admin/congregacoes", title: "Congregações", text: "Gerencie as congregações.", show: admin, icon: ICONS.congregacoes, bg: "#DCFCE7", cor: "#15803D" },
    { href: "/admin/pedidos", title: "Pedidos de oração", text: "Leia os pedidos recebidos.", show: admin, icon: ICONS.pedidos, bg: "#EDE9FE", cor: "#6D28D9" },
    { href: "/admin/usuarios", title: "Usuários", text: "Crie e gerencie contas de acesso.", show: admin, icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20a6.5 6.5 0 0 1 13 0 M16 4.5a3.5 3.5 0 0 1 0 6.5 M18 14a6 6 0 0 1 3.5 6", bg: "#CCFBF1", cor: "#0F766E" },
    { href: "/admin/metricas", title: "Métricas", text: "Veja os acessos ao site.", show: admin, icon: "M4 20h16 M6 20v-7 M12 20V5 M18 20v-10", bg: "#FEF3C7", cor: "#B45309" },
    { href: "/admin/perfil", title: "Meu Perfil", text: "Mude o seu apelido e a sua senha.", show: true, icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0", bg: "#E2E8F0", cor: "#334155" },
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
          <Link key={c.href} href={c.href} className="card flex items-center gap-4 p-5 hover:brightness-105">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: c.bg, color: c.cor }}>
              <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={c.icon} />
              </svg>
            </span>
            <span>
              <h2 className="text-xl font-bold">{c.title}</h2>
              <p className="mt-1">{c.text}</p>
            </span>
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
