import { siteConfig } from "@/lib/site-config";

const ICON_LINK =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2";

const TEXT_LINK =
  "inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-white/30 pr-4 text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2";

const ICON_PROPS = {
  viewBox: "0 0 24 24",
  width: 24,
  height: 24,
  "aria-hidden": true,
  focusable: false,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinejoin: "round" as const,
};

/**
 * Ícones das redes sociais, em SVG inline (ESPECIFICACAO §3).
 * `comTexto`: mostra o @ ao lado do ícone (rodapé). Sem ele, só ícone (menu ☰ do Header).
 */
export default function SocialLinks({
  className = "",
  comTexto = false,
}: {
  className?: string;
  comTexto?: boolean;
}) {
  const items = [
    {
      name: "Instagram",
      href: siteConfig.instagram.url,
      label: siteConfig.instagram.label,
      icon: (
        <svg {...ICON_PROPS}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
    {
      name: "Facebook",
      href: siteConfig.facebook.url,
      label: siteConfig.facebook.label,
      icon: (
        <svg {...ICON_PROPS}>
          <path
            d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8.5v3h2.4V21z"
            fill="currentColor"
            stroke="none"
          />
        </svg>
      ),
    },
    {
      name: "YouTube",
      href: siteConfig.youtube.url,
      label: siteConfig.youtube.label,
      icon: (
        <svg {...ICON_PROPS}>
          <rect x="2.5" y="5" width="19" height="14" rx="4" />
          <path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
  ];

  const base = comTexto ? "flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:gap-3" : "flex items-center gap-2";

  return (
    <div className={`${base} ${className}`}>
      {items.map((item) =>
        comTexto ? (
          <a
            key={item.name}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${item.name} ${item.label}`}
            className={TEXT_LINK}
          >
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </a>
        ) : (
          <a
            key={item.name}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.name}
            title={item.name}
            className={ICON_LINK}
          >
            {item.icon}
          </a>
        ),
      )}
    </div>
  );
}
