"use client";

import { useEffect, useRef } from "react";
import { asset } from "@/lib/asset";
import type { Photo } from "@/lib/photos";

const btn =
  "absolute inline-flex h-12 w-12 items-center justify-center rounded-full bg-black/60 text-3xl leading-none text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-gold";

/** Foto em tela cheia, com anterior/próxima (setas, teclado ou deslizando o dedo). Esc fecha. */
export default function Lightbox({ photos, index, onChange, onClose }: { photos: Photo[]; index: number; onChange: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const count = photos.length;
  const go = (step: number) => onChange((index + step + count) % count);
  const photo = photos[index];

  // <dialog> já prende o foco, trata Esc e devolve o foco ao fechar.
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d?.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={photo.caption}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
      className="fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none items-center justify-center bg-black/90 p-2"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(photo.src)} alt={photo.caption} className="max-h-full max-w-full rounded-lg object-contain" />
      <button type="button" onClick={onClose} aria-label="Fechar" className={`${btn} right-3 top-3`}>
        ×
      </button>
      {count > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className={`${btn} bottom-4 left-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2`}>
            ‹
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Próxima foto" className={`${btn} bottom-4 right-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2`}>
            ›
          </button>
        </>
      )}
    </dialog>
  );
}
