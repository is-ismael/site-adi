import type { EventDepartment, Profile } from "./types";

export function isAdmin(profile: Profile | null | undefined): boolean {
  return !!profile && profile.active && profile.role === "admin";
}

/** Admin gerencia todos; Líder só o seu departamento (RN04). */
export function canManageDepartment(profile: Profile | null | undefined, dept: EventDepartment): boolean {
  if (!profile || !profile.active) return false;
  if (profile.role === "admin") return true;
  return profile.role === "leader" && profile.department === dept;
}
