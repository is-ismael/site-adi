import Link from "next/link";
import { listPhotos } from "@/lib/photos";
import { siteConfig } from "@/lib/site-config";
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
  const link = "font-bold text-brand underline underline-offset-2 hover:text-navy";

  return (
    <>
      <RevealOnScroll />
      <HeroSlideshow photos={photos} />

      <div id="conteudo" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-12">
        <section data-reveal className="reveal text-center">
          <p className="mx-auto max-w-2xl text-lg leading-relaxed">
            Nosso desejo é ser uma bênção em sua vida e na de sua família. Com mais de 80 congregações na região,
            sempre há um lugar perto de você para nos visitar.
          </p>
          <p className="mt-4 text-base">
            Pastor Presidente: {siteConfig.president} | Instagram:{" "}
            <a className={link} href={siteConfig.instagram.url} target="_blank" rel="noopener noreferrer">
              {siteConfig.instagram.label}
            </a>{" "}
            | Facebook:{" "}
            <a className={link} href={siteConfig.facebook.url} target="_blank" rel="noopener noreferrer">
              {siteConfig.facebook.label}
            </a>
          </p>
        </section>

        <div className="mt-10">
          <NoticeBoard photos={photos} />
        </div>

        <section
          data-reveal
          className="reveal mt-10 flex flex-col items-center gap-4 rounded-2xl bg-brand px-6 py-8 text-center text-white sm:flex-row sm:justify-between sm:text-left"
          aria-labelledby="congregacao-titulo"
        >
          <h2 id="congregacao-titulo" className="text-xl font-bold text-white sm:text-2xl">
            Encontre a congregação mais perto de você
          </h2>
          <Link href="/congregacoes/?perto=1" className="btn-primary shrink-0">
            Ver no mapa
          </Link>
        </section>

        <section className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2" aria-label="Acesso rápido">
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

      <LiveSection />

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
