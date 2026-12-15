import {
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { getAuthClient, getDb } from "./firebase";
import type {
  Congregation,
  CongregationInput,
  Department,
  EventInput,
  EventItem,
  Invite,
  PasswordHelp,
  PrayerRequest,
  Profile,
} from "./types";

/** Erro com mensagem já pronta para o usuário. */
class UserMessageError extends Error {}

function toDate(v: unknown): Date | null {
  return v && typeof (v as { toDate?: unknown }).toDate === "function"
    ? (v as { toDate: () => Date }).toDate()
    : null;
}

/** Auth com os e-mails do Firebase em português (§5). */
function authClient() {
  const auth = getAuthClient();
  auth.languageCode = "pt-BR";
  return auth;
}

function checkPassword(password: string) {
  if (password.length < 8) throw new UserMessageError("A senha deve ter pelo menos 8 caracteres.");
}

export function friendlyError(e: unknown): string {
  if (e instanceof UserMessageError) return e.message;
  const code = typeof e === "object" && e && "code" in e ? String((e as { code: unknown }).code) : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "E-mail ou senha inválidos.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Aguarde alguns minutos.";
    case "auth/email-already-in-use":
      return "Este e-mail já está cadastrado.";
    case "auth/weak-password":
      return "A senha deve ter pelo menos 8 caracteres.";
    case "auth/invalid-action-code":
    case "auth/expired-action-code":
      return "Este link não é mais válido. Peça um novo.";
    case "permission-denied":
    case "firestore/permission-denied":
      return "Você não tem permissão para esta ação.";
    default:
      return "Erro inesperado. Tente novamente.";
  }
}

// ---------- Eventos ----------

export async function listEventsByYear(year: number): Promise<EventItem[]> {
  const q = query(
    collection(getDb(), "events"),
    where("date", ">=", `${year}-01-01`),
    where("date", "<=", `${year}-12-31`),
    orderBy("date"),
  );
  const snap = await getDocs(q);
  const items = snap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      title: x.title,
      department: x.department,
      date: x.date,
      time: x.time,
      location: x.location,
      description: x.description ?? "",
      updatedBy: x.updatedBy,
      updatedAt: toDate(x.updatedAt),
    } as EventItem;
  });
  // Ordena por data e horário no cliente (evita índice composto).
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

export async function saveEvent(input: EventInput, uid: string, id?: string): Promise<void> {
  const data = {
    title: input.title.trim(),
    department: input.department,
    date: input.date,
    time: input.time,
    location: input.location.trim(),
    description: (input.description ?? "").trim(),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  if (id) await setDoc(doc(getDb(), "events", id), data);
  else await addDoc(collection(getDb(), "events"), data);
}

export async function deleteEvent(id: string): Promise<void> {
  await deleteDoc(doc(getDb(), "events", id));
}

// ---------- Congregações ----------

export async function listCongregations(): Promise<Congregation[]> {
  const snap = await getDocs(collection(getDb(), "congregations"));
  return snap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        name: x.name,
        location: x.location,
        pastorName: x.pastorName,
        updatedBy: x.updatedBy,
        updatedAt: toDate(x.updatedAt),
      } as Congregation;
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export async function saveCongregation(input: CongregationInput, uid: string, id?: string): Promise<void> {
  const data = {
    name: input.name.trim(),
    location: input.location.trim(),
    pastorName: input.pastorName.trim(),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  if (id) await setDoc(doc(getDb(), "congregations", id), data);
  else await addDoc(collection(getDb(), "congregations"), data);
}

export async function deleteCongregation(id: string): Promise<void> {
  await deleteDoc(doc(getDb(), "congregations", id));
}

// ---------- Pedidos de oração ----------

export async function sendPrayer(message: string): Promise<void> {
  await addDoc(collection(getDb(), "prayers"), {
    message: message.trim(),
    createdAt: serverTimestamp(),
  });
}

export async function listPrayers(): Promise<PrayerRequest[]> {
  const snap = await getDocs(query(collection(getDb(), "prayers"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => ({
    id: d.id,
    message: d.data().message,
    createdAt: toDate(d.data().createdAt),
  }));
}

export async function deletePrayer(id: string): Promise<void> {
  await deleteDoc(doc(getDb(), "prayers", id));
}

// ---------- Usuários ----------

function toProfile(uid: string, x: DocumentData): Profile {
  return {
    uid,
    name: x.name,
    email: x.email,
    role: x.role,
    department: x.department ?? null,
    active: x.active === true,
    createdAt: toDate(x.createdAt),
  };
}

/** Perfil de users/{uid}; null se não existir. */
export async function getProfile(uid: string): Promise<Profile | null> {
  const snap = await getDoc(doc(getDb(), "users", uid));
  return snap.exists() ? toProfile(uid, snap.data()) : null;
}

export async function listUsers(): Promise<Profile[]> {
  const snap = await getDocs(collection(getDb(), "users"));
  return snap.docs
    .map((d) => toProfile(d.id, d.data()))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

function profileData(
  uid: string,
  v: { name: string; email: string; role: "admin" | "leader"; department: Department | null; invite?: string },
) {
  return {
    uid,
    name: v.name.trim(),
    email: v.email.trim(),
    role: v.role,
    department: v.role === "admin" ? null : v.department,
    active: true,
    createdAt: serverTimestamp(),
    ...(v.invite ? { invite: v.invite } : {}),
  };
}

export async function updateUser(
  uid: string,
  v: { name: string; role: "admin" | "leader"; department: Department | null; active: boolean },
): Promise<void> {
  await updateDoc(doc(getDb(), "users", uid), {
    name: v.name.trim(),
    role: v.role,
    department: v.role === "admin" ? null : v.department,
    active: v.active,
  });
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(authClient(), email.trim());
}

export async function signIn(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(authClient(), email.trim(), password);
}

// ---------- Primeiro acesso ----------

export async function isBootstrapped(): Promise<boolean> {
  const snap = await getDoc(doc(getDb(), "config", "bootstrap"));
  return snap.exists();
}

export async function bootstrapAdmin(v: { name: string; email: string; password: string }): Promise<void> {
  checkPassword(v.password);
  const auth = authClient();
  const cred = await createUserWithEmailAndPassword(auth, v.email.trim(), v.password);
  const uid = cred.user.uid;
  const db = getDb();
  const batch = writeBatch(db);
  batch.set(doc(db, "config", "bootstrap"), { createdBy: uid, createdAt: serverTimestamp() });
  batch.set(doc(db, "users", uid), profileData(uid, { name: v.name, email: v.email, role: "admin", department: null }));
  try {
    await batch.commit();
  } catch (e) {
    await signOut(auth);
    throw e;
  }
  // Refaz a sessão para o AuthProvider ler o perfil já gravado.
  await signOut(auth);
  await signInWithEmailAndPassword(auth, v.email.trim(), v.password);
  await sendVerificationSafe(auth.currentUser);
}

async function sendVerificationSafe(user: User | null): Promise<void> {
  if (!user || user.emailVerified) return;
  try {
    await sendEmailVerification(user);
  } catch {
    // A pessoa pode pedir o reenvio na tela "Confirme seu e-mail".
  }
}

export async function resendVerification(): Promise<void> {
  const user = authClient().currentUser;
  if (!user) throw new UserMessageError("Faça login novamente.");
  await sendEmailVerification(user);
}

/** Recarrega o usuário e o token; devolve se o e-mail já foi verificado. */
export async function refreshVerification(): Promise<boolean> {
  const user = authClient().currentUser;
  if (!user) return false;
  await user.reload();
  await user.getIdToken(true);
  return user.emailVerified;
}

// ---------- Ações de e-mail (/acao/) ----------

/** Confirma o e-mail; se houver sessão, atualiza usuário e token. */
export async function applyEmailVerification(oobCode: string): Promise<void> {
  const auth = authClient();
  await applyActionCode(auth, oobCode);
  const user = auth.currentUser;
  if (user) {
    await user.reload();
    await user.getIdToken(true);
  }
}

/** Valida o código de redefinição e devolve o e-mail da conta. */
export async function checkResetCode(oobCode: string): Promise<string> {
  return verifyPasswordResetCode(authClient(), oobCode);
}

export async function confirmNewPassword(oobCode: string, password: string): Promise<void> {
  checkPassword(password);
  await confirmPasswordReset(authClient(), oobCode, password);
}

// ---------- Convites (RN13) ----------

function toInvite(id: string, x: DocumentData): Invite {
  return {
    id,
    role: x.role,
    department: x.department ?? null,
    expiresAt: toDate(x.expiresAt),
    createdBy: x.createdBy,
    createdAt: toDate(x.createdAt),
    used: x.used === true,
    usedBy: x.usedBy ?? null,
    usedAt: toDate(x.usedAt),
  };
}

export function isInviteUsable(i: Invite | null): i is Invite {
  return !!i && !i.used && !!i.expiresAt && i.expiresAt.getTime() > Date.now();
}

export async function createInvite(v: {
  role: "admin" | "leader";
  department: Department | null;
  days: number;
}): Promise<string> {
  const uid = authClient().currentUser?.uid;
  if (!uid) throw new UserMessageError("Faça login novamente.");
  if (v.role === "leader" && !v.department) throw new UserMessageError("Escolha o departamento do líder.");
  const days = Math.min(7, Math.max(1, Math.floor(v.days)));
  const ref = doc(collection(getDb(), "invites"));
  await setDoc(ref, {
    role: v.role,
    department: v.role === "admin" ? null : v.department,
    expiresAt: Timestamp.fromMillis(Date.now() + days * 86400000),
    createdBy: uid,
    createdAt: serverTimestamp(),
    used: false,
    usedBy: null,
    usedAt: null,
  });
  return ref.id;
}

export async function listInvites(): Promise<Invite[]> {
  const snap = await getDocs(query(collection(getDb(), "invites"), where("used", "==", false)));
  return snap.docs
    .map((d) => toInvite(d.id, d.data()))
    .filter((i) => isInviteUsable(i))
    .sort((a, b) => (a.expiresAt?.getTime() ?? 0) - (b.expiresAt?.getTime() ?? 0));
}

export async function cancelInvite(id: string): Promise<void> {
  await deleteDoc(doc(getDb(), "invites", id));
}

export async function getInvite(id: string): Promise<Invite | null> {
  if (!/^[A-Za-z0-9]{20,}$/.test(id)) return null;
  const snap = await getDoc(doc(getDb(), "invites", id));
  return snap.exists() ? toInvite(snap.id, snap.data()) : null;
}

export async function registerWithInvite(
  inviteId: string,
  v: { name: string; email: string; password: string },
): Promise<void> {
  checkPassword(v.password);
  const invite = await getInvite(inviteId);
  if (!isInviteUsable(invite)) {
    throw new UserMessageError("Este link de cadastro não é válido. Peça um novo ao administrador.");
  }
  const auth = authClient();
  const cred = await createUserWithEmailAndPassword(auth, v.email.trim(), v.password);
  const uid = cred.user.uid;
  const db = getDb();
  const batch = writeBatch(db);
  batch.set(
    doc(db, "users", uid),
    profileData(uid, { name: v.name, email: v.email, role: invite.role, department: invite.department, invite: inviteId }),
  );
  batch.update(doc(db, "invites", inviteId), { used: true, usedBy: uid, usedAt: serverTimestamp() });
  try {
    await batch.commit();
  } catch (e) {
    try {
      await cred.user.delete();
    } catch {
      await signOut(auth);
    }
    throw e;
  }
  await sendVerificationSafe(cred.user);
  // Refaz a sessão para o AuthProvider ler o perfil já gravado.
  await signOut(auth);
  await signInWithEmailAndPassword(auth, v.email.trim(), v.password);
}

// ---------- Ajuda com senha (RN15) ----------

export async function requestPasswordHelp(email: string, message: string): Promise<void> {
  await addDoc(collection(getDb(), "passwordHelp"), {
    email: email.trim(),
    message: message.trim(),
    createdAt: serverTimestamp(),
  });
}

export async function listPasswordHelp(): Promise<PasswordHelp[]> {
  const snap = await getDocs(query(collection(getDb(), "passwordHelp"), orderBy("createdAt", "desc")));
  return snap.docs.map((d) => ({
    id: d.id,
    email: d.data().email,
    message: d.data().message ?? "",
    createdAt: toDate(d.data().createdAt),
  }));
}

export async function deletePasswordHelp(id: string): Promise<void> {
  await deleteDoc(doc(getDb(), "passwordHelp", id));
}
