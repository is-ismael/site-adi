import { asset } from "@/lib/asset";
import type { Photo } from "@/lib/photos";

export default function PhotoMarquee({ photos }: { photos: Photo[] }) {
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
            {set.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${copy}-${i}`}
                src={asset(p.src)}
                alt={copy === 0 ? p.caption : ""}
                loading="lazy"
                className="marquee-img"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
