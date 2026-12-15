"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import type { Photo } from "@/lib/photos";

const INTERVAL = 6000;
const TITLE = "Assembleia de Deus - Missão em Itajubá/MG".split(" ");

export default function HeroSlideshow({ photos }: { photos: Photo[] }) {
  const [active, setActive] = useState(0);
  const [hidden, setHidden] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = photos.length;

  const go = useCallback((i: number) => setActive(((i % count) + count) % count), [count]);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (count < 2 || hidden) return;
    const id = window.setTimeout(() => go(active + 1), INTERVAL);
    return () => window.clearTimeout(id);
  }, [active, count, hidden, go]);

  const caption = photos[active]?.caption ?? "";

  return (
    <section
      className="hero"
      aria-label="Apresentação"
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
      }}
    >
      {photos.map((p, i) => (
        <div key={p.src} className={`hero-slide${i === active ? " is-active" : ""}`} aria-hidden={i !== active}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset(p.src)}
            alt={p.caption}
            loading={i === 0 ? "eager" : "lazy"}
            className={`hero-img ${i % 2 === 0 ? "kb-a" : "kb-b"}`}
          />
        </div>
      ))}
      <div className="hero-overlay" />

      <div className="hero-content">
        <span className="hero-seal">Desde 1933</span>
        <h1 className="hero-title">
          {TITLE.map((w, i) => (
            <span key={i} className="hero-word" style={{ "--i": i } as React.CSSProperties}>
              {w}
            </span>
          ))}
        </h1>
        <p className="hero-slogan">Desde 1933 pregando que Jesus Salva, Cura, Batiza e Voltará</p>
        <div className="hero-actions">
          <Link href="/calendario" className="btn-primary">
            Ver calendário
          </Link>
          <Link href="/pedidos" className="btn-outline-light">
            Enviar pedido de oração
          </Link>
        </div>
      </div>

      {caption && <p className="hero-caption">{caption}</p>}

      {count > 1 && (
        <div className="hero-dots">
          {photos.map((_, i) => (
            <button
              key={i}
              type="button"
              className={`hero-dot${i === active ? " is-active" : ""}`}
              aria-label={`Ir para a foto ${i + 1}`}
              aria-current={i === active}
              onClick={() => go(i)}
            >
              <span className="hero-dot-bar" key={i === active ? `a${active}` : "i"} />
            </button>
          ))}
        </div>
      )}

      <a href="#conteudo" className="hero-scroll" aria-label="Role para baixo">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </section>
  );
}
