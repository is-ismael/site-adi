import Link from "next/link";
import { asset } from "@/lib/asset";
import { siteConfig } from "@/lib/site-config";
import SocialLinks from "@/components/SocialLinks";

const QUICK_LINKS = [
  { href: "/calendario", label: "Calendário" },
  { href: "/congregacoes", label: "Congregações" },
  { href: "/pedidos", label: "Pedidos de oração" },
  { href: "/ofertas", label: "Dízimos e ofertas" },
];

/** Rodapé de todas as páginas (ESPECIFICACAO §3). Sem estado: componente de servidor. */
export default function Footer() {
  const ano = new Date().getFullYear();

  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-[1120px] gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center gap-3">
            <img src={asset("/logoADI.png")} alt="" width={56} height={56} className="h-14 w-14 shrink-0" />
            <p className="font-title text-lg font-bold leading-tight">{siteConfig.churchName}</p>
          </div>
          <p className="text-base text-white/85">{siteConfig.slogan}</p>
          <p className="text-base">Pastor Presidente: {siteConfig.president}</p>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <h2 className="text-lg font-bold text-white">Siga a gente</h2>
          <SocialLinks comTexto />
        </div>

        <nav aria-label="Links rápidos" className="flex min-w-0 flex-col gap-1">
          <h2 className="mb-1 text-lg font-bold text-white">Links rápidos</h2>
          {QUICK_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center rounded-lg text-base text-white/90 underline-offset-2 hover:text-gold hover:underline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t border-white/15">
        <p className="mx-auto max-w-[1120px] px-4 py-4 text-center text-sm text-white/80">
          © {ano} Assembleia de Deus de Itajubá - Missão
        </p>
      </div>
    </footer>
  );
}
