import { deleteApp, getApps, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  initializeAuth,
  inMemoryPersistence,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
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
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { firebaseConfig, getAuthClient, getDb } from "./firebase";
import type {
  Congregation,
  CongregationInput,
  Department,
  EventInput,
  EventItem,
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
  v: { name: string; email: string; role: "admin" | "leader"; department: Department | null },
) {
  return {
    uid,
    name: v.name.trim(),
    email: v.email.trim(),
    role: v.role,
    department: v.role === "admin" ? null : v.department,
    active: true,
    createdAt: serverTimestamp(),
  };
}

export async function createUser(v: {
  name: string;
  email: string;
  password: string;
  role: "admin" | "leader";
  department: Department | null;
}): Promise<void> {
  checkPassword(v.password);
  if (v.role === "leader" && !v.department) throw new UserMessageError("Escolha o departamento do líder.");
  // Segunda instância: o Administrador continua logado na principal.
  const existing = getApps().find((a) => a.name === "secundario");
  const app = existing ?? initializeApp(firebaseConfig, "secundario");
  try {
    const auth = initializeAuth(app, { persistence: inMemoryPersistence });
    const cred = await createUserWithEmailAndPassword(auth, v.email.trim(), v.password);
    const uid = cred.user.uid;
    await signOut(auth);
    await setDoc(doc(getDb(), "users", uid), profileData(uid, v));
  } finally {
    await deleteApp(app);
  }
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
  await sendPasswordResetEmail(getAuthClient(), email.trim());
}

export async function signIn(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(getAuthClient(), email.trim(), password);
}

// ---------- Primeiro acesso ----------

export async function isBootstrapped(): Promise<boolean> {
  const snap = await getDoc(doc(getDb(), "config", "bootstrap"));
  return snap.exists();
}

export async function bootstrapAdmin(v: { name: string; email: string; password: string }): Promise<void> {
  checkPassword(v.password);
  const auth = getAuthClient();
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
}
