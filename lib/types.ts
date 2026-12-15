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

export interface Congregation {
  id: string;
  name: string;
  location: string;
  pastorName: string;
  updatedBy: string;
  updatedAt: Date | null;
}

export type CongregationInput = Omit<Congregation, "id" | "updatedBy" | "updatedAt">;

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

export interface PasswordHelp {
  id: string;
  email: string;
  message: string;
  createdAt: Date | null;
}
