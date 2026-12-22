import type { EventDepartment, InviteRole, Profile, Role } from "./types";

export const ROLE_LABEL: Record<Role, string> = {
  master: "Administrador Master",
  admin: "Administrador",
  media: "Mídia",
  leader: "Líder",
};

/** Nome que fica nos registros ("Lido por", "Oculto por"…). */
export const displayName = (p: Pick<Profile, "name" | "nickname">) => p.nickname || p.name;

const has = (p: Profile | null | undefined, ...roles: Role[]) => !!p && p.active && roles.includes(p.role);

/** Só o Master exclui (e mesmo assim nada sai do banco). */
export const isMaster = (p: Profile | null | undefined) => has(p, "master");

/** Painel completo: congregações, pedidos, usuários e métricas. */
export const isAdmin = (p: Profile | null | undefined) => has(p, "master", "admin");

/** Eventos de todos os departamentos, avisos e álbuns. */
export const isEditor = (p: Profile | null | undefined) => has(p, "master", "admin", "media");

/** Master, Administrador e Mídia gerenciam todos; Líder só o seu departamento (RN04). */
export function canManageDepartment(p: Profile | null | undefined, dept: EventDepartment): boolean {
  return isEditor(p) || (has(p, "leader") && p!.department === dept);
}

/** Cargos que a pessoa pode convidar. */
export function invitableRoles(p: Profile | null | undefined): InviteRole[] {
  if (isMaster(p)) return ["leader", "media", "admin"];
  return isAdmin(p) ? ["leader", "media"] : [];
}

/** Master edita todos (menos o cargo de Master); Administrador edita Líder, Mídia e o próprio nome. */
export function canEditUser(me: Profile | null | undefined, target: Profile): boolean {
  if (!me || !isAdmin(me)) return false;
  if (me.uid === target.uid) return true;
  return isMaster(me) ? target.role !== "master" : target.role === "leader" || target.role === "media";
}
