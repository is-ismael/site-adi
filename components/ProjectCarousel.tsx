"use client";

import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";

const INTERVAL = 6000;

// Textos e imagens ilustrativas (public/projetos). Para usar fotos reais, troque o arquivo em "img".
const projetos = [
  {
    title: "Evangelismo",
    desc: "Levando a mensagem de Jesus a quem ainda não a conhece.",
    img: "/projetos/evangelismo.svg",
    icon: "M3 11v2a1 1 0 0 0 1 1h2l9 4V6L6 10H4a1 1 0 0 0-1 1z M18.5 9a4 4 0 0 1 0 6 M7 14l1.5 6h3L10 15.3",
    bg: "#FFEDD5",
    cor: "#C2410C",
  },
  {
    title: "Missão no exterior",
    desc: "O Evangelho anunciado também além das fronteiras do nosso país.",
    img: "/projetos/missao-exterior.svg",
    icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c2.5 2.5 3.7 5.5 3.7 9s-1.2 6.5-3.7 9 M12 3C9.5 5.5 8.3 8.5 8.3 12s1.2 6.5 3.7 9",
    bg: "#DBEAFE",
    cor: "#1D4ED8",
  },
  {
    title: "Capelaria",
    desc: "Oração e palavra de conforto para quem enfrenta momentos difíceis.",
    img: "/projetos/capelaria.svg",
    icon: "M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z M7 12h3l1.5-2.5 2 5L15 12h2",
    bg: "#FCE7F3",
    cor: "#BE185D",
  },
  {
    title: "Projetos sociais",
    desc: "Ajuda prática às famílias que precisam, com o amor de Cristo.",
    img: "/projetos/projetos-sociais.svg",
    icon: "M3 10h18 M5 10l1.5 8.5a2 2 0 0 0 2 1.5h7a2 2 0 0 0 2-1.5L19 10 M8 10l3-6 M16 10l-3-6 M9.5 13.5v3 M14.5 13.5v3",
    bg: "#DCFCE7",
    cor: "#15803D",
  },
];

const arrow =
  "flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-2xl font-bold leading-none text-navy shadow hover:bg-surface-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

/** Carrossel de cards grandes: passa sozinho, aceita o dedo, as setas e as bolinhas. */
export default function ProjectCarousel() {
  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [stopped, setStopped] = useState(false); // depois que a pessoa mexe, não passa mais sozinho
  const [visible, setVisible] = useState(false);

  function goTo(i: number) {
    const el = track.current;
    if (!el) return;
    const n = (i + projetos.length) % projetos.length;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
    setIndex(n);
  }

  function pick(i: number) {
    setStopped(true);
    goTo(i);
  }

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || hover || stopped || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => {
      if (!document.hidden) goTo(index + 1);
    }, INTERVAL);
    return () => window.clearTimeout(id);
  }, [visible, hover, stopped, index]);

  return (
    <div
      role="group"
      aria-roledescription="carrossel"
      aria-label="Nossos projetos"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <ul
        ref={track}
        onPointerDown={() => setStopped(true)}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (stopped && el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
      >
        {projetos.map((p, i) => (
          <li key={p.title} aria-label={`${i + 1} de ${projetos.length}`} className="w-full shrink-0 snap-center px-0.5 pb-3">
            <article className="card grid h-full overflow-hidden shadow-none md:grid-cols-[3fr_2fr]">
              <img src={asset(p.img)} alt="" loading="lazy" className="aspect-[16/10] h-full w-full object-cover" />
              <div className="flex flex-col items-center justify-center gap-3 p-6 text-center md:p-8">
                <span className="flex h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: p.bg, color: p.cor }}>
                  <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={p.icon} />
                  </svg>
                </span>
                <h3 className="text-2xl font-bold md:text-3xl">{p.title}</h3>
                <p className="text-base leading-relaxed text-slate-600 md:text-lg">{p.desc}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex items-center justify-center gap-2">
        <button type="button" aria-label="Projeto anterior" onClick={() => pick(index - 1)} className={arrow}>‹</button>
        {projetos.map((p, i) => (
          <button
            key={p.title}
            type="button"
            aria-label={`Ver ${p.title}`}
            aria-current={i === index}
            onClick={() => pick(i)}
            className="flex h-11 w-7 items-center justify-center focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span className={`h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-gold" : "w-2.5 bg-line"}`} />
          </button>
        ))}
        <button type="button" aria-label="Próximo projeto" onClick={() => pick(index + 1)} className={arrow}>›</button>
      </div>
    </div>
  );
}
