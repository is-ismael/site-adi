import {
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteField,
  doc,
  FieldPath,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type WriteBatch,
} from "firebase/firestore";
import { getAuthClient, getDb } from "./firebase";
import type {
  Album,
  AlbumInput,
  Congregation,
  CongregationInput,
  Department,
  EventInput,
  EventItem,
  DailyStats,
  Invite,
  InviteRole,
  ItemState,
  Notice,
  NoticeInput,
  PasswordHelp,
  PrayerRequest,
  Profile,
  Role,
  ServiceTime,
} from "./types";
import { displayName, isAdmin, isEditor, isMaster } from "./permissions";
import { addDaysISO, todayISO } from "./dates";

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

// ---------- Ocultar e excluir (nada sai do banco) ----------

function stateFields(x: DocumentData): { state: ItemState; stateByName: string } {
  return { state: x.state === "hidden" || x.state === "deleted" ? x.state : "", stateByName: String(x.stateByName ?? "") };
}

const visible = (i: { state: ItemState }) => i.state === "";
const notDeleted = (i: { state: ItemState }) => i.state !== "deleted";

/** Apelido (ou nome) como está gravado agora: as regras conferem, e outra pessoa pode tê-lo mudado. */
async function signature(profile: Profile): Promise<string> {
  const me = await getProfile(profile.uid);
  return displayName(me ?? profile);
}

async function stateStamp(state: ItemState, profile: Profile) {
  return { state, stateByName: await signature(profile), stateAt: serverTimestamp() };
}

/** Ocultar ("hidden"), mostrar de novo ("") ou excluir ("deleted"). */
export async function setItemState(
  col: "congregations" | "albums" | "notices" | "prayers" | "passwordHelp" | "invites",
  id: string,
  state: ItemState,
  profile: Profile,
): Promise<void> {
  // Onde as regras exigem "quem alterou", vai junto.
  const extra =
    col === "notices"
      ? noticeStamp(profile)
      : col === "congregations" || col === "albums"
        ? { updatedBy: profile.uid, updatedAt: serverTimestamp() }
        : {};
  await updateDoc(doc(getDb(), col, id), { ...(await stateStamp(state, profile)), ...extra });
}

// ---------- Eventos ----------

function toEvent(id: string, x: DocumentData): EventItem {
  return {
    id,
    title: x.title,
    department: x.department,
    date: x.date,
    time: x.time,
    location: x.location,
    description: x.description ?? "",
    live: x.live === true,
    sede: x.sede === true,
    ...stateFields(x),
    updatedBy: x.updatedBy,
    updatedAt: toDate(x.updatedAt),
  };
}

/** Ano inteiro com uma leitura: calendar/{ano} guarda uma cópia dos eventos daquele ano. */
export async function listEventsByYear(year: number): Promise<EventItem[]> {
  const summary = await getDoc(doc(getDb(), "calendar", String(year)));
  let items: EventItem[];
  if (summary.exists()) {
    const events = (summary.data().events ?? {}) as Record<string, DocumentData>;
    items = Object.entries(events).map(([id, x]) => toEvent(id, x));
  } else {
    // Ano ainda sem resumo: lê os eventos um a um.
    const q = query(
      collection(getDb(), "events"),
      where("date", ">=", `${year}-01-01`),
      where("date", "<=", `${year}-12-31`),
      orderBy("date"),
    );
    items = (await getDocs(q)).docs.map((d) => toEvent(d.id, d.data())).filter(visible);
  }
  // Ordena por data e horário no cliente (evita índice composto).
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

/** Eventos ocultos, para quem pode mostrá-los de novo. */
export async function listHiddenEvents(): Promise<EventItem[]> {
  const snap = await getDocs(query(collection(getDb(), "events"), where("state", "==", "hidden")));
  return snap.docs.map((d) => toEvent(d.id, d.data()));
}

/** Põe no resumo do ano a cópia do evento (as regras exigem que sejam iguais). */
function addToSummary(batch: WriteBatch, year: string, id: string, fields: DocumentData): void {
  batch.set(
    doc(getDb(), "calendar", year),
    { events: { [id]: fields }, last: id },
    { mergeFields: [new FieldPath("events", id), "last"] },
  );
}

/** Tira do resumo do ano (oculto, excluído ou mudou de ano). O evento continua em events. */
function removeFromSummary(batch: WriteBatch, year: string, id: string): void {
  batch.set(doc(getDb(), "calendar", year), { events: { [id]: deleteField() }, last: id }, { merge: true });
}

/** O evento como está gravado hoje, ou null. */
async function savedEvent(id: string): Promise<DocumentData | null> {
  const snap = await getDoc(doc(getDb(), "events", id));
  return snap.exists() ? snap.data() : null;
}

export async function saveEvent(input: EventInput, uid: string, id?: string): Promise<void> {
  const fields = {
    title: input.title.trim(),
    department: input.department,
    date: input.date,
    time: input.time,
    location: input.location.trim(),
    description: (input.description ?? "").trim(),
    // Gravados só quando verdadeiros.
    ...(input.live ? { live: true } : {}),
    ...(input.sede && input.department !== "SEDE" ? { sede: true } : {}),
  };
  const ref = id ? doc(getDb(), "events", id) : doc(collection(getDb(), "events"));
  const saved = id ? await savedEvent(id) : null;
  const before = saved ? String(saved.date).slice(0, 4) : "";
  const year = fields.date.slice(0, 4);
  // Editar um evento oculto não o mostra de novo.
  const kept = saved?.state !== undefined ? { state: saved.state, stateByName: saved.stateByName, stateAt: saved.stateAt } : {};
  // O evento e o resumo do ano vão no mesmo lote.
  const batch = writeBatch(getDb());
  batch.set(ref, { ...fields, ...kept, updatedBy: uid, updatedAt: serverTimestamp() });
  if (saved?.state) removeFromSummary(batch, year, ref.id);
  else addToSummary(batch, year, ref.id, fields);
  if (before && before !== year) removeFromSummary(batch, before, ref.id);
  await batch.commit();
}

export async function setEventState(id: string, state: ItemState, profile: Profile): Promise<void> {
  const saved = await savedEvent(id);
  if (!saved) throw new UserMessageError("Este evento não foi encontrado.");
  const year = String(saved.date).slice(0, 4);
  const stamp = await stateStamp(state, profile);
  const batch = writeBatch(getDb());
  batch.update(doc(getDb(), "events", id), { ...stamp, updatedBy: profile.uid, updatedAt: serverTimestamp() });
  if (state) removeFromSummary(batch, year, id);
  else {
    const fields = { ...saved };
    for (const k of ["updatedBy", "updatedAt", "state", "stateByName", "stateAt"]) delete fields[k];
    addToSummary(batch, year, id, fields);
  }
  await batch.commit();
}

/** Eventos de hoje até hoje + days − 1, por data e horário (mural, §3). */
export async function listUpcomingEvents(days = 7): Promise<EventItem[]> {
  const from = todayISO();
  const to = addDaysISO(from, days - 1);
  const q = query(
    collection(getDb(), "events"),
    where("date", ">=", from),
    where("date", "<=", to),
    orderBy("date"),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => toEvent(d.id, d.data()))
    .filter(visible)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

// ---------- Congregações ----------

export async function listCongregations(withHidden = false): Promise<Congregation[]> {
  const snap = await getDocs(collection(getDb(), "congregations"));
  return snap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        name: x.name,
        location: x.location,
        pastorName: x.pastorName,
        lat: typeof x.lat === "number" ? x.lat : null,
        lng: typeof x.lng === "number" ? x.lng : null,
        services: Array.isArray(x.services) ? (x.services as ServiceTime[]) : [],
        ...stateFields(x),
        updatedBy: x.updatedBy,
        updatedAt: toDate(x.updatedAt),
      } as Congregation;
    })
    .filter(withHidden ? notDeleted : visible)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export async function saveCongregation(input: CongregationInput, uid: string, id?: string): Promise<void> {
  const hasPos = typeof input.lat === "number" && typeof input.lng === "number";
  const data = {
    name: input.name.trim(),
    location: input.location.trim(),
    pastorName: input.pastorName.trim(),
    lat: hasPos ? input.lat : null,
    lng: hasPos ? input.lng : null,
    services: (input.services ?? []).slice(0, 10).map((s) => ({
      day: s.day,
      time: s.time,
      label: (s.label ?? "").trim().slice(0, 60),
    })),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  // updateDoc: não mexe no que marca se está oculta.
  if (id) await updateDoc(doc(getDb(), "congregations", id), data);
  else await addDoc(collection(getDb(), "congregations"), data);
}

export async function listAlbums(withHidden = false): Promise<Album[]> {
  const snap = await getDocs(collection(getDb(), "albums"));
  return snap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        title: String(x.title),
        url: String(x.url),
        order: typeof x.order === "number" ? x.order : 0,
        createdByName: String(x.createdByName ?? ""),
        createdAt: toDate(x.createdAt),
        ...stateFields(x),
      };
    })
    .filter(withHidden ? notDeleted : visible)
    .sort((a, b) => a.order - b.order);
}

export async function saveAlbum(input: AlbumInput, profile: Profile, id?: string): Promise<void> {
  const data = { title: input.title.trim(), url: input.url.trim(), order: input.order, updatedBy: profile.uid, updatedAt: serverTimestamp() };
  // updateDoc: quem criou continua registrado.
  if (id) await updateDoc(doc(getDb(), "albums", id), data);
  else
    await addDoc(collection(getDb(), "albums"), {
      ...data,
      createdBy: profile.uid,
      createdByName: await signature(profile),
      createdAt: serverTimestamp(),
    });
}

/** Grava o `order` de vários álbuns de uma vez. */
export async function reorderAlbums(updates: { id: string; order: number }[], uid: string): Promise<void> {
  const db = getDb();
  const batch = writeBatch(db);
  for (const u of updates) batch.update(doc(db, "albums", u.id), { order: u.order, updatedBy: uid, updatedAt: serverTimestamp() });
  await batch.commit();
}

/** Busca coordenadas no Nominatim (uma consulta por chamada). null = não achou. */
export async function geocodeAddress(endereco: string): Promise<{ lat: number; lng: number } | null> {
  const q = endereco.trim();
  if (!q) return null;
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(q)}`,
    { headers: { Accept: "application/json" } },
  );
  if (!res.ok) return null;
  const list = (await res.json()) as { lat?: string; lon?: string }[];
  if (!Array.isArray(list) || list.length === 0) return null;
  const lat = parseFloat(list[0].lat ?? "");
  const lng = parseFloat(list[0].lon ?? "");
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

// ---------- Avisos (RN16) ----------

function toNotice(id: string, x: DocumentData): Notice {
  return {
    id,
    title: x.title,
    text: x.text ?? "",
    department: x.department ?? null,
    link: x.link ?? "",
    linkLabel: x.linkLabel ?? "",
    startDate: x.startDate ?? "",
    endDate: x.endDate,
    status: x.status === "draft" || x.status === "archived" ? x.status : "published",
    pinned: x.pinned === true,
    showPublished: x.showPublished === true,
    imageUrl: x.imageUrl ?? "",
    eventIds: Array.isArray(x.eventIds) ? (x.eventIds as string[]) : [],
    eventDate: x.eventDate ?? "",
    icon: x.icon ?? "alfinete",
    order: typeof x.order === "number" ? x.order : null,
    ...stateFields(x),
    createdBy: x.createdBy ?? "",
    createdByName: x.createdByName ?? "",
    createdAt: toDate(x.createdAt),
    updatedBy: x.updatedBy,
    updatedByName: x.updatedByName ?? "",
    updatedAt: toDate(x.updatedAt),
  };
}

/** Ordem do mural: fixados, depois `order` crescente; sem `order` vão depois (mais novos primeiro). */
export function sortNotices(a: Notice, b: Notice): number {
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
  if (a.order !== null && b.order !== null) return a.order - b.order;
  if (a.order !== null) return -1;
  if (b.order !== null) return 1;
  return (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0);
}

/** No ar hoje: published, startDate <= hoje <= endDate. Fixados primeiro, depois os mais novos. */
export async function listActiveNotices(): Promise<Notice[]> {
  const today = todayISO();
  const snap = await getDocs(
    query(collection(getDb(), "notices"), where("status", "==", "published"), where("endDate", ">=", today)),
  );
  return snap.docs
    .map((d) => toNotice(d.id, d.data()))
    .filter((n) => visible(n) && (!n.startDate || n.startDate <= today))
    .sort(sortNotices);
}

/** Líder: só os do seu departamento; os demais: todos. Inclui vencidos e ocultos. */
export async function listNoticesForAdmin(profile: Profile): Promise<Notice[]> {
  const col = collection(getDb(), "notices");
  const snap =
    isEditor(profile)
      ? await getDocs(col)
      : await getDocs(query(col, where("department", "==", profile.department)));
  return snap.docs
    .map((d) => toNotice(d.id, d.data()))
    .filter(notDeleted)
    .sort(sortNotices);
}

/** Master, Administrador e Mídia. Grava o `order` de cada aviso num único lote. */
export async function reorderNotices(updates: { id: string; order: number }[], profile: Profile): Promise<void> {
  const db = getDb();
  const batch = writeBatch(db);
  for (const u of updates) batch.update(doc(db, "notices", u.id), { order: u.order, ...noticeStamp(profile) });
  await batch.commit();
}

function noticeStamp(profile: Profile) {
  return { updatedBy: profile.uid, updatedByName: displayName(profile), updatedAt: serverTimestamp() };
}

export async function saveNotice(input: NoticeInput, profile: Profile, id?: string): Promise<void> {
  const link = input.link.trim();
  const data = {
    title: input.title.trim(),
    text: input.text.trim(),
    department: input.department,
    link,
    linkLabel: link ? input.linkLabel.trim() : "",
    startDate: input.startDate ?? "",
    endDate: input.endDate,
    status: input.status,
    pinned: input.pinned === true,
    showPublished: input.showPublished === true,
    imageUrl: (input.imageUrl ?? "").trim(),
    eventIds: input.eventIds.slice(0, 10),
    eventDate: input.eventDate,
    icon: input.icon,
    ...noticeStamp(profile),
  };
  // Edição por updateDoc: createdBy/createdByName/createdAt ficam como estão.
  if (id) await updateDoc(doc(getDb(), "notices", id), data);
  else
    await addDoc(collection(getDb(), "notices"), {
      ...data,
      order: Date.now(), // entra no fim da fila
      createdBy: profile.uid,
      createdByName: displayName(profile),
      createdAt: serverTimestamp(),
    });
}

/** Rascunho ou retirado → publicado. */
export async function publishNotice(id: string, profile: Profile): Promise<void> {
  await updateDoc(doc(getDb(), "notices", id), { status: "published", ...noticeStamp(profile) });
}

/** Retira do ar (arquivado); continua no histórico. */
export async function archiveNotice(id: string, profile: Profile): Promise<void> {
  await updateDoc(doc(getDb(), "notices", id), { status: "archived", ...noticeStamp(profile) });
}

/** Cria um rascunho igual ao aviso (começa hoje; termina em 7 dias se já venceu). */
export async function duplicateNotice(n: Notice, profile: Profile): Promise<void> {
  const today = todayISO();
  await saveNotice(
    {
      title: `${n.title} (cópia)`.slice(0, 80),
      text: n.text,
      department: n.department,
      link: n.link,
      linkLabel: n.linkLabel,
      startDate: today,
      endDate: n.endDate >= today ? n.endDate : addDaysISO(today, 7),
      status: "draft",
      pinned: n.pinned,
      showPublished: n.showPublished,
      imageUrl: n.imageUrl,
      eventIds: n.eventIds,
      eventDate: n.eventDate,
      icon: n.icon,
    },
    profile,
  );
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
  return snap.docs
    .map((d) => ({
      id: d.id,
      message: d.data().message,
      createdAt: toDate(d.data().createdAt),
      readByName: String(d.data().readByName ?? ""),
      readAt: toDate(d.data().readAt),
      ...stateFields(d.data()),
    }))
    .filter(notDeleted);
}

/** Registra quem leu (fica o primeiro). */
export async function markPrayerRead(id: string, profile: Profile): Promise<void> {
  await updateDoc(doc(getDb(), "prayers", id), { readBy: profile.uid, readByName: await signature(profile), readAt: serverTimestamp() });
}

// ---------- Usuários ----------

function toProfile(uid: string, x: DocumentData): Profile {
  return {
    uid,
    name: x.name,
    nickname: String(x.nickname ?? ""),
    email: x.email,
    role: x.role,
    department: x.department ?? null,
    active: x.active === true,
    createdAt: toDate(x.createdAt),
  };
}

const stillListed = (d: { data(): DocumentData }) => d.data().state !== "deleted";

/** Perfil de users/{uid}; null se não existir. */
export async function getProfile(uid: string): Promise<Profile | null> {
  const snap = await getDoc(doc(getDb(), "users", uid));
  return snap.exists() ? toProfile(uid, snap.data()) : null;
}

export async function listUsers(): Promise<Profile[]> {
  const snap = await getDocs(collection(getDb(), "users"));
  return snap.docs
    .filter(stillListed)
    .map((d) => toProfile(d.id, d.data()))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

function profileData(
  uid: string,
  v: { name: string; email: string; role: Role; department: Department | null; invite?: string },
) {
  return {
    uid,
    name: v.name.trim(),
    email: v.email.trim(),
    role: v.role,
    department: v.role === "leader" ? v.department : null,
    active: true,
    createdAt: serverTimestamp(),
    ...(v.invite ? { invite: v.invite } : {}),
  };
}

export async function updateUser(
  uid: string,
  v: { name: string; nickname: string; role: Role; department: Department | null; active: boolean },
): Promise<void> {
  await updateDoc(doc(getDb(), "users", uid), {
    name: v.name.trim(),
    nickname: v.nickname.trim(),
    role: v.role,
    department: v.role === "leader" ? v.department : null,
    active: v.active,
  });
}

/** Cada pessoa muda o próprio apelido; Administrador e Master, também o nome (regra). */
export async function updateMyData(uid: string, nickname: string, name?: string): Promise<void> {
  await updateDoc(doc(getDb(), "users", uid), { nickname: nickname.trim(), ...(name === undefined ? {} : { name: name.trim() }) });
}

/** Master: tira o usuário das listas e do painel. O cadastro continua no banco. */
export async function excludeUser(uid: string, profile: Profile): Promise<void> {
  await updateDoc(doc(getDb(), "users", uid), { active: false, ...(await stateStamp("deleted", profile)) });
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(authClient(), email.trim());
}

/** Troca a senha de quem está logado, sem precisar de e-mail. */
export async function changeMyPassword(current: string, next: string): Promise<void> {
  checkPassword(next);
  const user = authClient().currentUser;
  if (!user?.email) throw new UserMessageError("Faça login novamente.");
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
  } catch (e) {
    const code = typeof e === "object" && e && "code" in e ? String((e as { code: unknown }).code) : "";
    if (code === "auth/wrong-password" || code === "auth/invalid-credential") throw new UserMessageError("A senha atual não confere.");
    throw e;
  }
  await updatePassword(user, next);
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
    state: stateFields(x).state,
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
  return !!i && !i.used && !i.state && !!i.expiresAt && i.expiresAt.getTime() > Date.now();
}

export async function createInvite(v: {
  role: InviteRole;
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
    department: v.role === "leader" ? v.department : null,
    expiresAt: Timestamp.fromMillis(Date.now() + days * 86400000),
    createdBy: uid,
    createdAt: serverTimestamp(),
    used: false,
    usedBy: null,
    usedAt: null,
  });
  return ref.id;
}

export async function listInvites(profile: Profile): Promise<Invite[]> {
  // Administrador não vê convites de Administrador (regra), então a consulta já pede só os outros.
  const only = !isMaster(profile) && isAdmin(profile) ? [where("role", "in", ["leader", "media"])] : [];
  const snap = await getDocs(query(collection(getDb(), "invites"), where("used", "==", false), ...only));
  return snap.docs
    .map((d) => toInvite(d.id, d.data()))
    .filter((i) => isInviteUsable(i))
    .sort((a, b) => (a.expiresAt?.getTime() ?? 0) - (b.expiresAt?.getTime() ?? 0));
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

// ---------- Métricas de acesso (RN18) ----------

function pageKey(path: string): string {
  const p = (path.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  if (p === "/") return "inicio";
  if (p.startsWith("/admin")) return "painel";
  const first = p.split("/")[1];
  switch (first) {
    case "calendario":
    case "congregacoes":
    case "pedidos":
    case "ofertas":
    case "login":
      return first;
    default:
      return "outras";
  }
}

function sourceKey(): string {
  let host = "";
  try {
    host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : "";
  } catch {
    host = "";
  }
  if (!host || host === window.location.hostname.toLowerCase()) return "direto";
  const has = (...s: string[]) => s.some((x) => host === x || host.endsWith("." + x) || host.includes(x));
  if (has("instagram.com", "l.instagram.com")) return "instagram";
  if (has("facebook.com", "fb.com", "fb.me")) return "facebook";
  if (has("google.")) return "google";
  if (has("whatsapp.com", "wa.me")) return "whatsapp";
  if (has("youtube.com", "youtu.be")) return "youtube";
  return "outros";
}

function deviceKey(): string {
  const small = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 1023px)").matches;
  return small || /Mobi/i.test(navigator.userAgent) ? "celular" : "computador";
}

/** Hora "00".."23" no horário de Brasília. */
// Dia das métricas no fuso de Brasília ("AAAA-MM-DD"), igual à hora abaixo.
function statsDayBR(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

function hourKey(): string {
  const h = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    hourCycle: "h23",
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  return h.replace(/\D/g, "").padStart(2, "0").slice(0, 2);
}

/** Soma 1 visualização no dia (anônimo). Erros são silenciosos. */
export async function trackPageView(path: string): Promise<void> {
  try {
    if (typeof window === "undefined") return;
    const h = window.location.hostname;
    if (h === "localhost" || h === "127.0.0.1") return;
    const today = statsDayBR();
    let firstOfDay = false;
    try {
      if (localStorage.getItem("adi-visit") !== today) {
        localStorage.setItem("adi-visit", today);
        firstOfDay = true;
      }
    } catch {
      // sem localStorage: não conta visitante
    }
    let firstOfSession = true;
    try {
      firstOfSession = sessionStorage.getItem("adi-session") !== "1";
      sessionStorage.setItem("adi-session", "1");
    } catch {
      // segue como primeira página
    }
    const data: Record<string, unknown> = {
      date: today,
      views: increment(1),
      visitors: increment(firstOfDay ? 1 : 0),
      pages: { [pageKey(path)]: increment(1) },
      hours: { [hourKey()]: increment(1) },
    };
    if (firstOfSession) {
      data.sources = { [sourceKey()]: increment(1) };
      data.devices = { [deviceKey()]: increment(1) };
    }
    await setDoc(doc(getDb(), "stats", today), data, { merge: true });
  } catch (e) {
    console.debug("trackPageView", e);
  }
}

/** Admin: contadores diários com date >= from (AAAA-MM-DD). */
export async function listStatsSince(from: string): Promise<DailyStats[]> {
  const snap = await getDocs(query(collection(getDb(), "stats"), where("date", ">=", from)));
  return snap.docs.map((d) => {
    const x = d.data();
    return {
      date: x.date,
      views: x.views ?? 0,
      visitors: x.visitors ?? 0,
      pages: x.pages ?? {},
      sources: x.sources ?? {},
      devices: x.devices ?? {},
      hours: x.hours ?? {},
    } as DailyStats;
  });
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
  return snap.docs
    .filter((d) => !d.data().state)
    .map((d) => ({
      id: d.id,
      email: d.data().email,
      message: d.data().message ?? "",
      createdAt: toDate(d.data().createdAt),
    }));
}
