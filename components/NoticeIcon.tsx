import type { NoticeIconId } from "@/lib/types";

/** Ícones que quem cria o aviso pode escolher (RN16). O primeiro é o padrão. */
export const NOTICE_ICONS: { id: NoticeIconId; label: string; path: string }[] = [
  { id: "alfinete", label: "Alfinete", path: "M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" },
  { id: "calendario", label: "Calendário", path: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4" },
  { id: "megafone", label: "Comunicado", path: "M3 10v4a1 1 0 0 0 1 1h3l8 4V5L7 9H4a1 1 0 0 0-1 1zM18.5 8.5a5 5 0 0 1 0 7M7 15l1.5 5H11l-1-4" },
  { id: "estrela", label: "Destaque", path: "M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 3 1.1-6.2L3 9.7l6.2-.9z" },
  { id: "coracao", label: "Convite", path: "M12 20.5c-6-4-9-7.5-9-11.3A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2c0 3.8-3 7.3-9 11.3z" },
  { id: "atencao", label: "Atenção", path: "M12 4 2.5 20h19zM12 10v4.5M12 17.5v.01" },
];

/** Ícone desconhecido ou ausente (avisos antigos) vira o alfinete. */
export default function NoticeIcon({ icon }: { icon: string }) {
  const { path } = NOTICE_ICONS.find((i) => i.id === icon) ?? NOTICE_ICONS[0];
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={path} />
    </svg>
  );
}
