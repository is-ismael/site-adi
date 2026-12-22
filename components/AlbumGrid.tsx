"use client";

import { useEffect, useRef, useState } from "react";
import { listAlbums } from "@/lib/data";

/** Fotos lidas na publicação do site (lib/albums.json). */
export type AlbumPhotos = { title: string; url: string; photos: string[] };

const INTERVAL = 4500;
const SIZE = "=w480-h360-c-rw"; // miniatura 4:3 em WebP, cerca de 35 KB

function AlbumCard({ album, delay, className }: { album: AlbumPhotos; delay: number; className: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState<string[]>([]);
  const photos = album.photos.filter((p) => !broken.includes(p));
  const count = photos.length;

  // Só passa as fotos com o cartão na tela.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || count < 2) return;
    let id = window.setTimeout(function next() {
      if (!document.hidden) setIndex((i) => i + 1);
      id = window.setTimeout(next, INTERVAL);
    }, INTERVAL + delay);
    return () => window.clearTimeout(id);
  }, [visible, count, delay]);

  // Carrega só a foto atual; com o cartão na tela, também a anterior (que está sumindo) e a próxima.
  const current = count ? index % count : 0;
  const near = !count ? [] : visible ? [...new Set([(current + count - 1) % count, current, (current + 1) % count])] : [current];

  return (
    <a
      ref={ref}
      href={album.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`relative block aspect-4/3 overflow-hidden rounded-2xl bg-navy text-white shadow-md transition-shadow hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${className}`}
    >
      {near.map((i) => (
        <img
          key={photos[i]}
          src={photos[i] + SIZE}
          alt=""
          loading="lazy"
          decoding="async"
          fetchPriority="low"
          referrerPolicy="no-referrer"
          onError={() => setBroken((b) => [...b, photos[i]])}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 motion-reduce:transition-none ${i === current ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      <span className="absolute inset-x-0 bottom-0 flex flex-col bg-linear-to-t from-black/85 via-black/55 to-transparent px-3 pb-2 pt-8">
        <span className="text-base font-bold leading-tight sm:text-lg">{album.title}</span>
        <span className="text-xs text-white/90 sm:text-sm">
          Ver no Google Fotos <span aria-hidden="true">↗</span>
          <span className="sr-only"> (abre em outra aba)</span>
        </span>
      </span>
    </a>
  );
}

/** Álbuns do Google Fotos. A lista vem do banco (painel); as fotos, de lib/albums.json. */
export default function AlbumGrid({ albums }: { albums: AlbumPhotos[] }) {
  const [list, setList] = useState(albums);

  useEffect(() => {
    listAlbums()
      .then((docs) => setList(docs.map((d) => ({ title: d.title, url: d.url, photos: albums.find((a) => a.url === d.url)?.photos ?? [] }))))
      .catch(() => {}); // sem banco, fica a lista da publicação
  }, [albums]);

  if (list.length === 0) return null;
  const width =
    list.length === 1
      ? "w-full max-w-md"
      : "w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)]";
  return (
    <section className="mx-auto max-w-5xl px-4 pt-12" aria-labelledby="albuns-titulo">
      <h2 id="albuns-titulo" className="mb-5 text-center text-2xl font-bold">
        Álbuns de fotos
      </h2>
      <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
        {list.map((a, i) => (
          <AlbumCard key={a.url} album={a} delay={(i % 3) * 1100} className={width} />
        ))}
      </div>
    </section>
  );
}
