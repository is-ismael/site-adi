"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminGuard from "@/components/AdminGuard";
import { useAuth } from "@/components/AuthProvider";
import { createUser, friendlyError, listUsers, sendPasswordReset, updateUser } from "@/lib/data";
import { DEPARTMENTS } from "@/lib/departments";
import type { Department, Profile } from "@/lib/types";

const input = "rounded-[10px] border border-line px-3";

function Manager() {
  const { user } = useAuth();
  const [items, setItems] = useState<Profile[]>([]);
  const [editUid, setEditUid] = useState<string | undefined>();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "leader">("leader");
  const [department, setDepartment] = useState<Department | "">("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const editingSelf = !!editUid && editUid === user?.uid;

  const load = useCallback(async () => {
    try {
      setItems(await listUsers());
    } catch (e) {
      setErr(friendlyError(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  function reset() {
    setEditUid(undefined);
    setName("");
    setEmail("");
    setPassword("");
    setRole("leader");
    setDepartment("");
  }

  function startEdit(p: Profile) {
    setEditUid(p.uid);
    setName(p.name);
    setEmail(p.email);
    setPassword("");
    setRole(p.role);
    setDepartment(p.department ?? "");
    setMsg("");
    setErr("");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    if (role === "leader" && !department) {
      setErr("Escolha o departamento do líder.");
      return;
    }
    const dept = role === "leader" ? (department as Department) : null;
    setBusy(true);
    try {
      if (editUid) {
        const current = items.find((i) => i.uid === editUid);
        await updateUser(editUid, { name, role, department: dept, active: current?.active ?? true });
        setMsg("Usuário atualizado.");
      } else {
        await createUser({ name, email, password, role, department: dept });
        setMsg("Usuário criado.");
      }
      reset();
      await load();
    } catch (e2) {
      setErr(friendlyError(e2));
    }
    setBusy(false);
  }

  async function toggleActive(p: Profile) {
    if (p.active && !window.confirm("Tem certeza que deseja excluir?")) return;
    setMsg("");
    setErr("");
    try {
      await updateUser(p.uid, { name: p.name, role: p.role, department: p.department, active: !p.active });
      setMsg(p.active ? "Acesso removido." : "Acesso reativado.");
      await load();
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  async function resetPassword(p: Profile) {
    setMsg("");
    setErr("");
    try {
      await sendPasswordReset(p.email);
      setMsg("E-mail de nova senha enviado.");
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="text-3xl font-bold">Usuários</h1>
      <form onSubmit={onSubmit} className="card mt-6 flex flex-col gap-4 p-5">
        <h2 className="text-xl font-bold">{editUid ? "Editar usuário" : "Novo usuário"}</h2>
        <div className="flex flex-col gap-1">
          <label htmlFor="us-nome" className="font-semibold">Nome</label>
          <input id="us-nome" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="us-email" className="font-semibold">E-mail</label>
          <input id="us-email" type="email" required disabled={!!editUid} value={email} onChange={(e) => setEmail(e.target.value)} className={`${input} disabled:bg-gray-100`} />
        </div>
        {!editUid && (
          <div className="flex flex-col gap-1">
            <label htmlFor="us-senha" className="font-semibold">Senha inicial (mínimo 8 caracteres)</label>
            <input id="us-senha" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          </div>
        )}
        <div className="flex flex-col gap-1">
          <label htmlFor="us-perfil" className="font-semibold">Perfil</label>
          <select
            id="us-perfil"
            value={role}
            disabled={editingSelf}
            onChange={(e) => setRole(e.target.value as "admin" | "leader")}
            className={`${input} disabled:bg-gray-100`}
          >
            <option value="leader">Líder</option>
            <option value="admin">Administrador</option>
          </select>
          {editingSelf && <p className="text-sm">Você não pode tirar de si o papel de Administrador.</p>}
        </div>
        {role === "leader" && (
          <div className="flex flex-col gap-1">
            <label htmlFor="us-depto" className="font-semibold">Departamento</label>
            <select id="us-depto" required value={department} onChange={(e) => setDepartment(e.target.value as Department | "")} className={input}>
              <option value="">Selecione</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
            {busy ? "Salvando..." : editUid ? "Salvar alterações" : "Criar usuário"}
          </button>
          {editUid && (
            <button type="button" onClick={reset} className="btn-secondary">Cancelar</button>
          )}
        </div>
      </form>
      {msg && <p role="status" className="mt-4 font-semibold text-green-700">{msg}</p>}
      {err && <p role="alert" className="mt-4 font-semibold text-red-700">{err}</p>}
      <ul className="mt-6 flex flex-col gap-3">
        {items.map((p) => (
          <li key={p.uid} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-bold">{p.name}{!p.active && " (sem acesso)"}</p>
              <p className="break-all">{p.email}</p>
              <p>
                {p.role === "admin" ? "Administrador" : "Líder"}
                {p.department ? ` · ${p.department}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => startEdit(p)} className="btn-secondary">Editar</button>
              <button type="button" onClick={() => resetPassword(p)} className="btn-secondary">Enviar e-mail de nova senha</button>
              {p.uid !== user?.uid &&
                (p.active ? (
                  <button type="button" onClick={() => toggleActive(p)} className="btn-danger">Remover acesso</button>
                ) : (
                  <button type="button" onClick={() => toggleActive(p)} className="btn-primary">Reativar</button>
                ))}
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
    <AdminGuard adminOnly>
      <Manager />
    </AdminGuard>
  );
}
