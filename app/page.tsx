import Link from "next/link";
import { asset } from "@/lib/asset";
import { ICONS } from "@/lib/menu";
import { listPhotos } from "@/lib/photos";
import AlbumGrid from "@/components/AlbumGrid";
import albums from "@/lib/albums.json";
import HeroSlideshow from "@/components/HeroSlideshow";
import PhotoMarquee from "@/components/PhotoMarquee";
import RevealOnScroll from "@/components/RevealOnScroll";
import NoticeBoard from "@/components/NoticeBoard";
import LiveSection from "@/components/LiveSection";

const cards = [
  { title: "Calendário", desc: "Cultos e eventos de cada dia", href: "/calendario", icon: ICONS.calendario, bg: "#DBEAFE", cor: "#1D4ED8" },
  { title: "Congregações", desc: "A igreja mais perto de você", href: "/congregacoes", icon: ICONS.congregacoes, bg: "#DCFCE7", cor: "#15803D" },
  { title: "Pedidos de oração", desc: "Envie seu pedido anônimo", href: "/pedidos", icon: ICONS.pedidos, bg: "#EDE9FE", cor: "#6D28D9" },
  { title: "Dízimos e ofertas", desc: "Chave PIX e dados bancários", href: "/ofertas", icon: ICONS.ofertas, bg: "#FEF3C7", cor: "#B45309" },
];

export default function HomePage() {
  const photos = listPhotos();
  // Segunda foto se houver; senão, a primeira (ESPECIFICACAO §3, item 3)
  const visitPhoto = photos[1] ?? photos[0];

  return (
    <>
      <RevealOnScroll />
      <HeroSlideshow photos={photos} />

      {/* Ordem (§3): hero → Venha nos visitar → Mural → Assista ao vivo → 4 cards → Álbuns → Momentos */}
      <div id="conteudo" className="mx-auto max-w-5xl scroll-mt-20 px-4 pt-12">
        <section
          data-reveal
          className="reveal card grid items-center gap-6 p-5 sm:grid-cols-2 sm:p-8"
          aria-labelledby="visita-titulo"
        >
          {visitPhoto && (
            <img
              src={asset(visitPhoto.src)}
              alt={visitPhoto.caption}
              loading="lazy"
              className="h-56 w-full rounded-2xl object-cover sm:h-72"
            />
          )}
          <div className="flex flex-col items-center gap-5 text-center sm:items-start sm:text-left">
            <h2 id="visita-titulo" className="text-2xl font-bold sm:text-3xl">
              Venha nos visitar! Encontre a igreja mais perto de você:
            </h2>
            <Link href="/congregacoes/?perto=1" className="btn-primary btn-pin">
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                aria-hidden="true"
                focusable="false"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pin-icon shrink-0"
              >
                <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              Ver no mapa
            </Link>
          </div>
        </section>

        <div className="mt-12">
          <NoticeBoard photos={photos} />
        </div>
      </div>

      {/* Espaço de pelo menos 48 px (mt-12) entre o bloco anterior e a faixa (§3, item 5) */}
      <div className="mt-12">
        <LiveSection />
      </div>

      <div className="mx-auto max-w-5xl px-4 pt-12">
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Acesso rápido">
          {cards.map((c, i) => (
            <Link
              key={c.href}
              href={c.href}
              data-reveal
              style={{ "--d": `${i * 120}ms` } as React.CSSProperties}
              className="reveal home-card card flex min-w-0 flex-col items-center gap-2 p-4 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: c.bg, color: c.cor }}>
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={c.icon} />
                </svg>
              </span>
              <h2 className="text-base font-bold leading-tight sm:text-lg">{c.title}</h2>
              <p className="text-sm leading-snug text-slate-600">{c.desc}</p>
              <span aria-hidden="true" className="mt-auto pt-1 text-sm font-bold text-brand">
                Acessar →
              </span>
            </Link>
          ))}
        </section>
      </div>

      <AlbumGrid albums={albums} />

      {photos.length > 0 && (
        <section className="pb-12 pt-12" aria-labelledby="momentos">
          <h2 id="momentos" data-reveal className="reveal mb-5 px-4 text-center text-2xl font-bold">
            Momentos da nossa igreja
          </h2>
          <PhotoMarquee photos={photos} />
        </section>
      )}
    </>
  );
}
