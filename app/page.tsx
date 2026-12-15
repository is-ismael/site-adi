import Link from "next/link";
import { asset } from "@/lib/asset";
import { listPhotos } from "@/lib/photos";
import HeroSlideshow from "@/components/HeroSlideshow";
import PhotoMarquee from "@/components/PhotoMarquee";
import RevealOnScroll from "@/components/RevealOnScroll";
import NoticeBoard from "@/components/NoticeBoard";
import LiveSection from "@/components/LiveSection";

const cards = [
  { n: 1, title: "Calendário", desc: "Veja os eventos de cada dia do ano e filtre por departamento.", href: "/calendario" },
  { n: 2, title: "Congregações", desc: "Encontre o endereço de cada congregação e o nome do pastor local.", href: "/congregacoes" },
  { n: 3, title: "Pedidos de oração", desc: "Envie seu pedido anônimo de forma simples e segura.", href: "/pedidos" },
  { n: 4, title: "Dízimos e ofertas", desc: "Copie a chave PIX e consulte os dados bancários para contribuição.", href: "/ofertas" },
];

export default function HomePage() {
  const photos = listPhotos();
  // Segunda foto se houver; senão, a primeira (ESPECIFICACAO §3, item 3)
  const visitPhoto = photos[1] ?? photos[0];

  return (
    <>
      <RevealOnScroll />
      <HeroSlideshow photos={photos} />

      {/* Ordem (§3): hero → Venha nos visitar → Mural → Assista ao vivo → 4 cards → Momentos */}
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
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2" aria-label="Acesso rápido">
          {cards.map((c, i) => (
            <article key={c.n} data-reveal style={{ "--d": `${i * 120}ms` } as React.CSSProperties} className="reveal home-card card flex flex-col gap-3 p-6">
              <span className="home-card-num" aria-hidden="true">
                {c.n}
              </span>
              <h2 className="text-xl font-bold">{c.title}</h2>
              <p className="flex-1 text-base">{c.desc}</p>
              <Link href={c.href} className="btn-secondary self-start">
                Acessar
              </Link>
            </article>
          ))}
        </section>
      </div>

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
