export type Department = "UFADI" | "UVADI" | "UMADI" | "UCADI" | "GERAL" | "LOCAL";

// Eventos aceitam também "SEDE" (cultos de terça e domingo); perfis e avisos não.
export type EventDepartment = Department | "SEDE";

export interface EventItem {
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

export type EventInput = Omit<EventItem, "id" | "updatedBy" | "updatedAt">;

export const WEEKDAY_NAMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;

export type WeekdayName = (typeof WEEKDAY_NAMES)[number];

export interface ServiceTime {
  day: WeekdayName;
  time: string; // "HH:mm"
  label: string;
}

export interface Congregation {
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

export type CongregationInput = Omit<Congregation, "id" | "updatedBy" | "updatedAt">;

export type NoticeStatus = "draft" | "published" | "archived";

/** Álbum público do Google Fotos (coleção `albums`). */
export interface Album {
  id: string;
  title: string;
  url: string;
  order: number;
}

export type NoticeIconId = "alfinete" | "calendario" | "megafone" | "estrela" | "coracao" | "atencao";

export interface Notice {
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
  "id" | "order" | "createdBy" | "createdByName" | "createdAt" | "updatedBy" | "updatedByName" | "updatedAt"
>;

export interface PrayerRequest {
  id: string;
  message: string;
  createdAt: Date | null;
}

export interface Profile {
  uid: string;
  name: string;
  email: string;
  role: "admin" | "leader";
  department: Department | null;
  active: boolean;
  createdAt: Date | null;
  invite?: string;
}

export interface Invite {
  id: string;
  role: "admin" | "leader";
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
