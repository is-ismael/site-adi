"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

export default function AdminGuard({ adminOnly = false, children }: { adminOnly?: boolean; children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  const blockedLeader = adminOnly && profile?.role !== "admin";

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (profile && blockedLeader) router.replace("/admin");
  }, [loading, user, profile, blockedLeader, router]);

  if (loading) return <p className="p-6 text-center">Carregando...</p>;
  if (!user) return null;
  if (!profile) return <p className="p-6 text-center" role="alert">Sua conta não tem acesso ao painel.</p>;
  if (blockedLeader) return null;
  return <>{children}</>;
}
