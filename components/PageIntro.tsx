/** Ícone de traço no mesmo estilo dos do menu. */
export function Icon({ path, size = 24 }: { path: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={path} />
    </svg>
  );
}

/** Versículo em destaque, na cor da página. */
export function Verse({ text, reference, bg, cor }: { text: string; reference: string; bg: string; cor: string }) {
  return (
    <blockquote className="rounded-2xl px-5 py-3 text-center italic" style={{ backgroundColor: bg }}>
      “{text}” <cite className="block text-sm font-bold not-italic" style={{ color: cor }}>{reference}</cite>
    </blockquote>
  );
}

/** Abertura acolhedora de uma página: ícone, título e, se houver, um recado para quem visita. */
export default function PageIntro({ icon, bg, cor, title, text }: { icon: string; bg: string; cor: string; title: string; text?: string }) {
  return (
    <header className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full shadow-sm" style={{ backgroundColor: bg, color: cor }}>
        <Icon path={icon} size={44} />
      </span>
      <h1 className="font-title text-3xl font-bold md:text-4xl">{title}</h1>
      {text && <p className="text-lg leading-relaxed">{text}</p>}
    </header>
  );
}
