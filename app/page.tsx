import Link from "next/link";
import { asset } from "@/lib/asset";
import { ICONS } from "@/lib/menu";
import { listPhotos } from "@/lib/photos";
import AlbumGrid from "@/components/AlbumGrid";
import albums from "@/lib/albums.json";
import HeroSlideshow from "@/components/HeroSlideshow";
import RevealOnScroll from "@/components/RevealOnScroll";
import NoticeBoard from "@/components/NoticeBoard";
import LiveSection from "@/components/LiveSection";

const cards = [
  { title: "Calendário", desc: "Cultos e eventos de cada dia", href: "/calendario", icon: ICONS.calendario, bg: "#DBEAFE", cor: "#1D4ED8" },
  { title: "Congregações", desc: "A igreja mais perto de você", href: "/congregacoes", icon: ICONS.congregacoes, bg: "#DCFCE7", cor: "#15803D" },
  { title: "Pedidos de oração", desc: "Envie seu pedido anônimo", href: "/pedidos", icon: ICONS.pedidos, bg: "#EDE9FE", cor: "#6D28D9" },
  { title: "Dízimos e ofertas", desc: "Contribua pela chave PIX", href: "/ofertas", icon: ICONS.ofertas, bg: "#FEF3C7", cor: "#B45309" },
];

// Textos de apresentação dos projetos da igreja (sem link).
const projetos = [
  {
    title: "Evangelismo",
    desc: "Levando a mensagem de Jesus a quem ainda não a conhece.",
    icon: "M3 11v2a1 1 0 0 0 1 1h2l9 4V6L6 10H4a1 1 0 0 0-1 1z M18.5 9a4 4 0 0 1 0 6 M7 14l1.5 6h3L10 15.3",
    bg: "#FFEDD5",
    cor: "#C2410C",
  },
  {
    title: "Missão no exterior",
    desc: "O Evangelho anunciado também além das fronteiras do nosso país.",
    icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c2.5 2.5 3.7 5.5 3.7 9s-1.2 6.5-3.7 9 M12 3C9.5 5.5 8.3 8.5 8.3 12s1.2 6.5 3.7 9",
    bg: "#DBEAFE",
    cor: "#1D4ED8",
  },
  {
    title: "Capelaria",
    desc: "Oração e palavra de conforto para quem enfrenta momentos difíceis.",
    icon: "M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.800A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z M7 12h3l1.5-2.5 2 5L15 12h2",
    bg: "#FCE7F3",
    cor: "#BE185D",
  },
  {
    title: "Projetos sociais",
    desc: "Ajuda prática às famílias que precisam, com o amor de Cristo.",
    icon: "M3 10h18 M5 10l1.5 8.500a2 2 0 0 0 2 1.500h7a2 2 0 0 0 2-1.500L19 10 M8 10l3-6 M16 10l-3-6 M9.5 13.500v3 M14.5 13.500v3",
    bg: "#DCFCE7",
    cor: "#15803D",
  },
];

export default function HomePage() {
  const photos = listPhotos();
  // Segunda foto se houver; senão, a primeira (ESPECIFICACAO §3, item 3)
  const visitPhoto = photos[1] ?? photos[0];

  return (
    <>
      <RevealOnScroll />
      <HeroSlideshow photos={photos} />

      {/* Ordem (§3): hero → Venha nos visitar → Mural → Assista ao vivo → 4 cards → Nossos projetos → Álbuns */}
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

      <section className="mx-auto max-w-5xl px-4 pt-12" aria-labelledby="projetos-titulo">
        <h2 id="projetos-titulo" data-reveal className="reveal mb-5 text-center text-2xl font-bold">
          Nossos projetos
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {projetos.map((p, i) => (
            <li
              key={p.title}
              data-reveal
              style={{ "--d": `${i * 120}ms` } as React.CSSProperties}
              className="reveal card flex items-center gap-4 p-4 sm:flex-col sm:gap-2 sm:text-center"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: p.bg, color: p.cor }}>
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={p.icon} />
                </svg>
              </span>
              <div>
                <h3 className="text-lg font-bold leading-tight">{p.title}</h3>
                <p className="mt-1 text-sm leading-snug text-slate-600">{p.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="pb-12">
        <AlbumGrid albums={albums} />
      </div>

    </>
  );
}
