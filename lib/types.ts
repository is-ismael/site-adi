export type Department = "UFADI" | "UVADI" | "UMADI" | "UCADI" | "GERAL" | "LOCAL";

// Eventos aceitam também "SEDE" (cultos de terça e domingo); perfis e avisos não.
export type EventDepartment = Department | "SEDE";

export type Role = "master" | "admin" | "media" | "leader";

/** '' visível · 'hidden' oculto (pode voltar) · 'deleted' excluído (some para todos). Nada sai do banco. */
export type ItemState = "" | "hidden" | "deleted";

export interface Hideable {
  state: ItemState;
  stateByName: string; // quem ocultou ou excluiu
}

export interface EventItem extends Hideable {
  id: string;
  title: string;
  department: EventDepartment;
  date: string; // "AAAA-MM-DD"
  time: string; // "HH:mm" ou "" (a confirmar)
  location: string;
  description: string;
  live: boolean; // vai ter transmissão ao vivo
  sede: boolean; // aparece também no filtro Sede (a cor continua a do departamento)
  updatedBy: string;
  updatedAt: Date | null;
}

export type EventInput = Omit<EventItem, "id" | "updatedBy" | "updatedAt" | keyof Hideable>;

export const WEEKDAY_NAMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;

export type WeekdayName = (typeof WEEKDAY_NAMES)[number];

export interface ServiceTime {
  day: WeekdayName;
  time: string; // "HH:mm"
  label: string;
}

export interface Congregation extends Hideable {
  id: string;
  name: string;
  location: string;
  pastorName: string;
  lat: number | null;
  lng: number | null;
  services: ServiceTime[];
  updatedBy: string;
  updatedAt: Date | null;
}

export type CongregationInput = Omit<Congregation, "id" | "updatedBy" | "updatedAt" | keyof Hideable>;

export type NoticeStatus = "draft" | "published" | "archived";

/** Álbum público do Google Fotos (coleção `albums`). */
export interface Album extends Hideable {
  id: string;
  title: string;
  url: string;
  order: number;
  createdByName: string;
  createdAt: Date | null;
}

export type AlbumInput = Pick<Album, "title" | "url" | "order">;

export type NoticeIconId = "alfinete" | "calendario" | "megafone" | "estrela" | "coracao" | "atencao";

export interface Notice extends Hideable {
  id: string;
  title: string;
  text: string;
  department: Department | null; // null = Geral
  link: string; // "" ou https://
  linkLabel: string;
  startDate: string; // "AAAA-MM-DD" ou "" (já começou)
  endDate: string; // "AAAA-MM-DD"
  status: NoticeStatus;
  pinned: boolean;
  showPublished: boolean; // mostra "Publicado …" no mural (RN16)
  imageUrl: string; // "" ou https://… ou /avisos/… (RN16)
  eventIds: string[]; // eventos vinculados: o mural mostra só o aviso (RN16)
  eventDate: string; // "AAAA-MM-DD" ou "" (data à direita na lista do mural)
  icon: NoticeIconId; // ícone na lista do mural (RN16)
  order: number | null; // menor = aparece antes; null em avisos antigos
  createdBy: string;
  createdByName: string;
  createdAt: Date | null;
  updatedBy: string;
  updatedByName: string;
  updatedAt: Date | null;
}

export type NoticeInput = Omit<
  Notice,
  "id" | "order" | "createdBy" | "createdByName" | "createdAt" | "updatedBy" | "updatedByName" | "updatedAt" | keyof Hideable
>;

export interface PrayerRequest extends Hideable {
  id: string;
  message: string;
  createdAt: Date | null;
  readByName: string; // "" = ainda não lido
  readAt: Date | null;
}

export interface Profile {
  uid: string;
  name: string;
  nickname: string; // "" = usa o nome; é o que aparece nos registros
  email: string;
  role: Role;
  department: Department | null;
  active: boolean;
  createdAt: Date | null;
  invite?: string;
}

export type InviteRole = Exclude<Role, "master">;

export interface Invite {
  id: string;
  state: ItemState; // 'hidden' = cancelado
  role: InviteRole;
  department: Department | null;
  expiresAt: Date | null;
  createdBy: string;
  createdAt: Date | null;
  used: boolean;
  usedBy: string | null;
  usedAt: Date | null;
}

export interface DailyStats {
  date: string;
  views: number;
  visitors: number;
  pages: Record<string, number>;
  sources: Record<string, number>;
  devices: Record<string, number>;
  hours: Record<string, number>;
}

export interface PasswordHelp {
  id: string;
  email: string;
  message: string;
  createdAt: Date | null;
}
