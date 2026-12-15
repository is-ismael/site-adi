import Link from "next/link";
import { listPhotos } from "@/lib/photos";
import { siteConfig } from "@/lib/site-config";
import HeroSlideshow from "@/components/HeroSlideshow";
import PhotoMarquee from "@/components/PhotoMarquee";
import RevealOnScroll from "@/components/RevealOnScroll";
import CountUp from "@/components/CountUp";

const cards = [
  { n: 1, title: "Calendário", desc: "Veja os eventos de cada dia do ano e filtre por departamento.", href: "/calendario" },
  { n: 2, title: "Congregações", desc: "Encontre o endereço de cada congregação e o nome do pastor local.", href: "/congregacoes" },
  { n: 3, title: "Pedidos de oração", desc: "Envie seu pedido anônimo de forma simples e segura.", href: "/pedidos" },
  { n: 4, title: "Dízimos e ofertas", desc: "Copie a chave PIX e consulte os dados bancários para contribuição.", href: "/ofertas" },
];

export default function HomePage() {
  const photos = listPhotos();
  const years = new Date().getFullYear() - siteConfig.foundedYear;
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

        <section data-reveal className="reveal card mt-10 grid grid-cols-1 gap-6 px-4 py-8 sm:grid-cols-3" aria-label="Números">
          <CountUp to={80} suffix="+" label="congregações" />
          <CountUp to={years} label="anos de história" />
          <CountUp to={5} label="departamentos" />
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

      {photos.length > 0 && (
        <section className="pb-12" aria-labelledby="momentos">
          <h2 id="momentos" data-reveal className="reveal mb-5 px-4 text-center text-2xl font-bold">
            Momentos da nossa igreja
          </h2>
          <PhotoMarquee photos={photos} />
        </section>
      )}
    </>
  );
}
