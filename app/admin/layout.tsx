/** Telas do painel: os botões secundários são mais suaves (ver .painel em globals.css). */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="painel">{children}</div>;
}
