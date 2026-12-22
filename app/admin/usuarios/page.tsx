"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminGuard from "@/components/AdminGuard";
import { useAuth } from "@/components/AuthProvider";
import { scrollToId } from "@/lib/scroll";
import {
  createInvite,
  excludeUser,
  friendlyError,
  listInvites,
  listPasswordHelp,
  listUsers,
  sendPasswordReset,
  setItemState,
  updateUser,
} from "@/lib/data";
import { ROLE_LABEL, canEditUser, invitableRoles, isMaster } from "@/lib/permissions";
import { DEPARTMENTS, deptLabel } from "@/lib/departments";
import type { Department, Invite, InviteRole, PasswordHelp, Profile, Role } from "@/lib/types";

const input = "rounded-[10px] border border-line px-3";

function inviteLink(id: string): string {
  return `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/cadastro/?convite=${id}`;
}

function whatsappUrl(link: string): string {
  return "https://wa.me/?text=" + encodeURIComponent("Olá! Use este link para criar seu acesso ao site da ADI Missão: " + link);
}

function fmt(d: Date | null): string {
  if (!d) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function Manager() {
  const { user, profile } = useAuth();
  const master = isMaster(profile);
  const roles = invitableRoles(profile);
  const [items, setItems] = useState<Profile[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [helps, setHelps] = useState<PasswordHelp[]>([]);
  const [editUid, setEditUid] = useState<string | undefined>();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("leader");
  const [department, setDepartment] = useState<Department | "">("");
  const [invRole, setInvRole] = useState<InviteRole>("leader");
  const [invDept, setInvDept] = useState<Department | "">("");
  const [invDays, setInvDays] = useState(3);
  const [newLink, setNewLink] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);


  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const [u, i, h] = await Promise.all([listUsers(), listInvites(profile), listPasswordHelp()]);
      setItems(u);
      setInvites(i);
      setHelps(h);
    } catch (e) {
      setErr(friendlyError(e));
    }
  }, [profile]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function reset() {
    setEditUid(undefined);
    setName("");
    setNickname("");
    setEmail("");
    setRole("leader");
    setDepartment("");
  }

  function startEdit(p: Profile) {
    scrollToId("editar-usuario");
    setEditUid(p.uid);
    setName(p.name);
    setNickname(p.nickname || p.name);
    setEmail(p.email);
    setRole(p.role);
    setDepartment(p.department ?? "");
    setMsg("");
    setErr("");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editUid) return;
    setMsg("");
    setErr("");
    if (role === "leader" && !department) {
      setErr("Escolha o departamento do líder.");
      return;
    }
    const dept = role === "leader" ? (department as Department) : null;
    setBusy(true);
    try {
      const current = items.find((i) => i.uid === editUid);
      await updateUser(editUid, { name, nickname: nickname.trim() === name.trim() ? "" : nickname, role, department: dept, active: current?.active ?? true });
      setMsg("Usuário atualizado.");
      reset();
      scrollToId("topo");
      await load();
    } catch (e2) {
      setErr(friendlyError(e2));
    }
    setBusy(false);
  }

  async function onInvite(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    setNewLink("");
    if (invRole === "leader" && !invDept) {
      setErr("Escolha o departamento do líder.");
      return;
    }
    setBusy(true);
    try {
      const id = await createInvite({
        role: invRole,
        department: invRole === "leader" ? (invDept as Department) : null,
        days: invDays,
      });
      setNewLink(inviteLink(id));
      setMsg("Link de cadastro criado.");
      await load();
    } catch (e2) {
      setErr(friendlyError(e2));
    }
    setBusy(false);
  }

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setMsg("Link copiado!");
    } catch {
      setErr("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  }

  async function onCancelInvite(id: string) {
    if (!profile || !window.confirm("Cancelar este convite? O link deixa de funcionar.")) return;
    setMsg("");
    setErr("");
    try {
      await setItemState("invites", id, "hidden", profile);
      setMsg("Convite cancelado.");
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  async function toggleActive(p: Profile) {
    if (p.active && !window.confirm(`Desativar o acesso de ${p.name}? Dá para reativar depois.`)) return;
    setMsg("");
    setErr("");
    try {
      await updateUser(p.uid, { name: p.name, nickname: p.nickname, role: p.role, department: p.department, active: !p.active });
      setMsg(p.active ? "Acesso desativado." : "Acesso reativado.");
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  async function onExclude(p: Profile) {
    if (!profile || !window.confirm(`Excluir ${p.name}? A conta perde o acesso e some das listas. O registro continua guardado no banco.`)) return;
    setMsg("");
    setErr("");
    try {
      await excludeUser(p.uid, profile);
      if (editUid === p.uid) reset();
      setMsg("Usuário excluído.");
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  async function resetPassword(address: string) {
    setMsg("");
    setErr("");
    try {
      await sendPasswordReset(address);
      setMsg("Link de nova senha enviado. Avise a pessoa para olhar também a caixa de spam.");
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  async function concludeHelp(id: string) {
    if (!profile || !window.confirm("Marcar este pedido de ajuda como concluído?")) return;
    setMsg("");
    setErr("");
    try {
      await setItemState("passwordHelp", id, "hidden", profile);
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 id="topo" className="scroll-mt-20 text-3xl font-bold">Usuários</h1>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}

      {!inviteOpen ? (
        <button type="button" onClick={() => { setInviteOpen(true); setMsg(""); setErr(""); }} className="btn-primary mt-6">+ Convidar usuário</button>
      ) : (
      <form onSubmit={onInvite} className="card mt-6 flex flex-col gap-4 p-5">
        <h2 className="text-xl font-bold">Gerar link de cadastro</h2>
        <div className="flex flex-col gap-1">
          <label htmlFor="iv-perfil" className="font-semibold">Perfil</label>
          <select id="iv-perfil" value={invRole} onChange={(e) => setInvRole(e.target.value as InviteRole)} className={input}>
            {roles.map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]}</option>
            ))}
          </select>
        </div>
        {invRole === "leader" && (
          <div className="flex flex-col gap-1">
            <label htmlFor="iv-depto" className="font-semibold">Departamento</label>
            <select id="iv-depto" required value={invDept} onChange={(e) => setInvDept(e.target.value as Department | "")} className={input}>
              <option value="">Selecione</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{deptLabel(d)}</option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <label htmlFor="iv-dias" className="font-semibold">Validade</label>
          <select id="iv-dias" value={invDays} onChange={(e) => setInvDays(Number(e.target.value))} className={input}>
            <option value={1}>1 dia</option>
            <option value={3}>3 dias</option>
            <option value={7}>7 dias</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">Gerar link</button>
          <button type="button" onClick={() => { setInviteOpen(false); setNewLink(""); }} className="btn-secondary">Fechar</button>
        </div>
        {newLink && (
          <div className="flex flex-col gap-2">
            <p className="break-all rounded-[10px] border border-line bg-white p-3">{newLink}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copy(newLink)} className="btn-secondary">Copiar link</button>
              <a href={whatsappUrl(newLink)} target="_blank" rel="noopener noreferrer" className="btn-secondary">Enviar pelo WhatsApp</a>
            </div>
          </div>
        )}
      </form>
      )}

      <h2 className="mt-8 text-xl font-bold">Convites pendentes</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {invites.map((i) => (
          <li key={i.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-bold">
                {ROLE_LABEL[i.role]}
                {i.department ? ` · ${deptLabel(i.department)}` : ""}
              </p>
              <p>Vale até {fmt(i.expiresAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copy(inviteLink(i.id))} className="btn-secondary">Copiar link</button>
              <a href={whatsappUrl(inviteLink(i.id))} target="_blank" rel="noopener noreferrer" className="btn-secondary">Enviar pelo WhatsApp</a>
              <button type="button" onClick={() => onCancelInvite(i.id)} className="btn-danger">Cancelar</button>
            </div>
          </li>
        ))}
        {invites.length === 0 && <li>Nenhum convite pendente.</li>}
      </ul>

      <h2 className="mt-8 text-xl font-bold">Pedidos de ajuda com senha</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {helps.map((h) => (
          <li key={h.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="break-all font-bold">{h.email}</p>
              {h.message && <p className="break-words">{h.message}</p>}
              <p className="text-sm">{fmt(h.createdAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => resetPassword(h.email)} className="btn-secondary">Enviar link de nova senha</button>
              <button type="button" onClick={() => concludeHelp(h.id)} className="btn-danger">Concluir</button>
            </div>
          </li>
        ))}
        {helps.length === 0 && <li>Nenhum pedido de ajuda.</li>}
      </ul>

      <h2 className="mt-8 text-xl font-bold">Usuários cadastrados</h2>
      {editUid && (
        <form id="editar-usuario" onSubmit={onSubmit} className="card mt-3 flex scroll-mt-20 flex-col gap-4 p-5">
          <h3 className="text-lg font-bold">Editar usuário</h3>
          <div className="flex flex-col gap-1">
            <label htmlFor="us-nome" className="font-semibold">Nome</label>
            <input id="us-nome" required maxLength={80} value={name} onChange={(e) => { if (nickname === name) setNickname(e.target.value); setName(e.target.value); }} className={input} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="us-apelido" className="font-semibold">Apelido</label>
            <input id="us-apelido" maxLength={40} value={nickname} onChange={(e) => setNickname(e.target.value)} aria-describedby="us-apelido-ajuda" className={input} />
            <p id="us-apelido-ajuda" className="text-sm">Começa igual ao nome. Aparece nos registros do que a pessoa fizer, para identificá-la.</p>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="us-email" className="font-semibold">E-mail</label>
            <input id="us-email" type="email" disabled value={email} readOnly className={`${input}`} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="us-perfil" className="font-semibold">Perfil</label>
            <select id="us-perfil" value={role} onChange={(e) => setRole(e.target.value as Role)} className={`${input} disabled:bg-gray-100`}>
              {roles.map((r) => (
                <option key={r} value={r}>{ROLE_LABEL[r]}</option>
              ))}
            </select>
          </div>
          {role === "leader" && (
            <div className="flex flex-col gap-1">
              <label htmlFor="us-depto" className="font-semibold">Departamento</label>
              <select id="us-depto" required value={department} onChange={(e) => setDepartment(e.target.value as Department | "")} className={input}>
                <option value="">Selecione</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{deptLabel(d)}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">{busy ? "Salvando..." : "Salvar alterações"}</button>
            <button type="button" onClick={reset} className="btn-secondary">Cancelar</button>
          </div>
        </form>
      )}
      <ul className="mt-3 flex flex-col gap-3">
        {items.map((p) => (
          <li key={p.uid} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-bold">{p.name}{!p.active && " (sem acesso)"}</p>
              {p.nickname && <p>Apelido: <strong>{p.nickname}</strong></p>}
              <p className="break-all">{p.email}</p>
              <p className={p.role === "master" ? "text-gray-500" : ""}>
                {ROLE_LABEL[p.role]}
                {p.department ? ` · ${deptLabel(p.department)}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.uid === user?.uid ? (
                <p className="text-sm text-gray-600">
                  Para mudar os seus dados, abra o <Link href="/admin/perfil" className="text-brand underline">Meu Perfil</Link>.
                </p>
              ) : canEditUser(profile, p) && (
                <>
                  <button type="button" onClick={() => startEdit(p)} className="btn-secondary">Editar</button>
                  <button type="button" onClick={() => resetPassword(p.email)} className="btn-secondary">Enviar link de nova senha</button>
                  {p.active ? (
                    <button type="button" onClick={() => toggleActive(p)} className="btn-secondary">Desativar acesso</button>
                  ) : (
                    <button type="button" onClick={() => toggleActive(p)} className="btn-primary">Reativar</button>
                  )}
                  {master && (
                    <button type="button" onClick={() => onExclude(p)} className="btn-danger">Excluir</button>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
        {items.length === 0 && !err && <li>Nenhum usuário cadastrado.</li>}
      </ul>
    </div>
  );
}

export default function UsuariosAdminPage() {
  return (
    <AdminGuard need="admin">
      <Manager />
    </AdminGuard>
  );
}
