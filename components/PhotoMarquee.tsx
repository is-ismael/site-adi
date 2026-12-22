"use client";

import { useState } from "react";
import Lightbox from "@/components/Lightbox";
import { asset } from "@/lib/asset";
import type { Photo } from "@/lib/photos";

export default function PhotoMarquee({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (photos.length === 0) return null;
  // Repete para o trilho ficar mais largo que a tela; o segundo conjunto (aria-hidden) fecha o loop de -50%.
  // Cada conjunto precisa ser mais largo que telas grandes (~2000 px): pelo menos 12 fotos.
  const reps = Math.max(1, Math.ceil(12 / photos.length));
  const set = Array.from({ length: reps }, () => photos).flat();
  return (
    <div className="marquee" aria-label="Momentos da nossa igreja">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <div key={copy} className="marquee-set" aria-hidden={copy === 1 ? "true" : undefined}>
            {set.map((p, i) => {
              // Só a primeira volta entra na navegação por teclado.
              const first = copy === 0 && i < photos.length;
              return (
                <button
                  key={`${copy}-${i}`}
                  type="button"
                  onClick={() => setOpen(i % photos.length)}
                  tabIndex={first ? 0 : -1}
                  aria-label={first ? `Ampliar: ${p.caption}` : undefined}
                  className="flex-none cursor-zoom-in rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset(p.thumb)} alt="" loading="lazy" decoding="async" fetchPriority="low" className="marquee-img" />
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {open !== null && <Lightbox photos={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}
