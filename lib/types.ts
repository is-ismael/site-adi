export type Department = "UFADI" | "UVADI" | "UMADI" | "UCADI" | "CAMPO" | "LOCAL";

export interface EventItem {
  id: string;
  title: string;
  department: Department;
  date: string; // "AAAA-MM-DD"
  time: string; // "HH:mm"
  location: string;
  description: string;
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

export interface Notice {
  id: string;
  title: string;
  text: string;
  department: Department | null; // null = Geral
  link: string; // "" ou https://
  linkLabel: string;
  endDate: string; // "AAAA-MM-DD"
  pinned: boolean;
  showPublished: boolean; // mostra "Publicado …" no mural (RN16)
  imageUrl: string; // "" ou https://… ou /avisos/… (RN16)
  updatedBy: string;
  updatedAt: Date | null;
}

export type NoticeInput = Omit<Notice, "id" | "updatedBy" | "updatedAt">;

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
}

export interface PasswordHelp {
  id: string;
  email: string;
  message: string;
  createdAt: Date | null;
}
