import NextLive from "./NextLive";
import { siteConfig } from "@/lib/site-config";

/** Faixa "Assista ao vivo" (§3, item 6). Sem estado: não precisa de "use client". */
export default function LiveSection() {
  const gold = "#dc9b14";
  return (
    <section data-reveal className="reveal bg-navy text-white" aria-labelledby="live-titulo">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-5 px-4 py-12 text-center sm:flex-row sm:text-left">
        <svg
          viewBox="0 0 64 64"
          width="72"
          height="72"
          aria-hidden="true"
          focusable="false"
          className="shrink-0"
        >
          <circle cx="32" cy="32" r="7" fill={gold} />
          <path className="live-wave" d="M20 22A14 14 0 0 0 20 42" fill="none" stroke={gold} strokeWidth="3" strokeLinecap="round" />
          <path className="live-wave" d="M44 22A14 14 0 0 1 44 42" fill="none" stroke={gold} strokeWidth="3" strokeLinecap="round" />
          <path className="live-wave live-wave-2" d="M14 16A24 24 0 0 0 14 48" fill="none" stroke={gold} strokeWidth="3" strokeLinecap="round" />
          <path className="live-wave live-wave-2" d="M50 16A24 24 0 0 1 50 48" fill="none" stroke={gold} strokeWidth="3" strokeLinecap="round" />
        </svg>

        <div className="min-w-0 flex-1">
          <h2 id="live-titulo" className="text-2xl font-bold text-white sm:text-3xl">
            Assista o culto ao vivo
          </h2>
          <p className="mt-2 text-base sm:text-lg">{siteConfig.live.schedule}</p>
          <NextLive />
        </div>

        <a
          href={siteConfig.live.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary shrink-0"
        >
          Assistir no YouTube
        </a>
      </div>
    </section>
  );
}
