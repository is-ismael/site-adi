"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import AdminGuard from "@/components/AdminGuard";
import { useAuth } from "@/components/AuthProvider";
import PasswordInput from "@/components/PasswordInput";
import { changeMyPassword, friendlyError, updateMyData } from "@/lib/data";
import { deptLabel } from "@/lib/departments";
import { ROLE_LABEL, isAdmin } from "@/lib/permissions";

const input = "min-h-11 rounded-[10px] border border-line px-3";

function Status({ ok, error }: { ok: string; error: string }) {
  return (
    <>
      {ok && <p role="status" className="font-semibold text-green-700">{ok}</p>}
      {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
    </>
  );
}

function Profile() {
  const { profile, refreshProfile } = useAuth();
  const [nickname, setNickname] = useState("");
  const [name, setName] = useState("");
  const [editData, setEditData] = useState(false);
  const [editPass, setEditPass] = useState(false);
  const [nickMsg, setNickMsg] = useState({ ok: "", error: "" });
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passMsg, setPassMsg] = useState({ ok: "", error: "" });
  const [busy, setBusy] = useState(false);

  if (!profile) return null;
  const canRename = isAdmin(profile);

  function openData() {
    setName(profile!.name);
    setNickname(profile!.nickname || profile!.name);
    setNickMsg({ ok: "", error: "" });
    setEditData(true);
  }

  function closePass() {
    setEditPass(false);
    setCurrent("");
    setNext("");
    setConfirm("");
    setPassMsg({ ok: "", error: "" });
  }

  async function saveNickname(e: FormEvent) {
    e.preventDefault();
    setNickMsg({ ok: "", error: "" });
    setBusy(true);
    try {
      const nome = canRename ? name.trim() : profile!.name;
      if (!nome) {
        setNickMsg({ ok: "", error: "Informe o seu nome." });
        setBusy(false);
        return;
      }
      const igualAoNome = nickname.trim() === "" || nickname.trim() === nome;
      await updateMyData(profile!.uid, igualAoNome ? "" : nickname, canRename ? nome : undefined);
      await refreshProfile();
      setEditData(false);
      setNickMsg({ ok: "Dados salvos.", error: "" });
    } catch (err) {
      setNickMsg({ ok: "", error: friendlyError(err) });
    }
    setBusy(false);
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setPassMsg({ ok: "", error: "" });
    if (next !== confirm) {
      setPassMsg({ ok: "", error: "As senhas não conferem." });
      return;
    }
    setBusy(true);
    try {
      await changeMyPassword(current, next);
      closePass();
      setPassMsg({ ok: "Senha alterada. Use a nova no próximo acesso.", error: "" });
    } catch (err) {
      setPassMsg({ ok: "", error: friendlyError(err) });
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-10">
      <Link href="/admin" className="inline-flex min-h-11 items-center self-start text-brand underline">← Voltar ao painel</Link>
      <h1 className="text-3xl font-bold">Meu Perfil</h1>

      <dl className="card grid gap-3 p-5 sm:grid-cols-2">
        <div><dt className="text-sm font-bold">Nome</dt><dd>{profile.name}</dd></div>
        <div><dt className="text-sm font-bold">Apelido</dt><dd>{profile.nickname || profile.name}</dd></div>
        <div><dt className="text-sm font-bold">E-mail</dt><dd className="break-all">{profile.email}</dd></div>
        <div><dt className="text-sm font-bold">Cargo</dt><dd>{ROLE_LABEL[profile.role]}</dd></div>
        {profile.department && <div><dt className="text-sm font-bold">Departamento</dt><dd>{deptLabel(profile.department)}</dd></div>}
      </dl>

      {nickMsg.ok && <Status {...nickMsg} />}
      {passMsg.ok && <Status {...passMsg} />}
      {(!editData || !editPass) && (
        <div className="flex flex-wrap gap-3">
          {!editData && (
            <button type="button" onClick={openData} className="btn-secondary">
              {canRename ? "Editar nome e apelido" : "Editar apelido"}
            </button>
          )}
          {!editPass && (
            <button type="button" onClick={() => { setPassMsg({ ok: "", error: "" }); setEditPass(true); }} className="btn-secondary">
              Trocar senha
            </button>
          )}
        </div>
      )}

      {editData && (
      <form onSubmit={saveNickname} className="card flex flex-col gap-2 p-5">
        {canRename && (
          <>
            <label htmlFor="nome" className="text-xl font-bold">Nome</label>
            <input
              id="nome"
              required
              maxLength={80}
              value={name}
              onChange={(e) => { if (nickname === name) setNickname(e.target.value); setName(e.target.value); }}
              className={input}
            />
          </>
        )}
        <label htmlFor="apelido" className="text-xl font-bold">Apelido</label>
        <p id="apelido-ajuda" className="text-sm">
          É o que aparece quando você marca um pedido como lido, oculta ou cria algo. Começa igual ao seu nome; troque se quiser algo que identifique melhor você.
        </p>
        <input id="apelido" aria-describedby="apelido-ajuda" maxLength={40} value={nickname} onChange={(e) => setNickname(e.target.value)} className={input} />
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">Salvar</button>
          <button type="button" onClick={() => { setEditData(false); setNickMsg({ ok: "", error: "" }); }} className="btn-secondary">Cancelar</button>
        </div>
        <Status {...nickMsg} />
      </form>
      )}

      {editPass && (
      <form onSubmit={savePassword} className="card flex flex-col gap-3 p-5">
        <h2 className="text-xl font-bold">Trocar senha</h2>
        <PasswordInput id="senha-atual" label="Senha atual" required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <PasswordInput id="senha-nova" label="Nova senha (mínimo 8 caracteres)" required minLength={8} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        <PasswordInput id="senha-confirma" label="Confirmar a nova senha" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">Trocar senha</button>
          <button type="button" onClick={closePass} className="btn-secondary">Cancelar</button>
        </div>
        <Status {...passMsg} />
        <p className="text-sm">Não lembra a senha atual? Saia e use &quot;Esqueci minha senha&quot; na tela de login.</p>
      </form>
      )}
    </div>
  );
}

export default function PerfilPage() {
  return (
    <AdminGuard>
      <Profile />
    </AdminGuard>
  );
}
