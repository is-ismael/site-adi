"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOutUser, useAuth } from "@/components/AuthProvider";
import SocialLinks from "@/components/SocialLinks";
import { asset } from "@/lib/asset";
import { SHOW_MENU_EVENT } from "@/lib/menu";
import { siteConfig } from "@/lib/site-config";

const MENU = [
  // icon: traços de um SVG 24×24
  { href: "/", label: "Início", icon: "M3 11.5 12 4l9 7.5M5 10v10h14V10M10 20v-6h4v6" },
  { href: "/calendario", label: "Calendário", icon: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" },
  { href: "/congregacoes", label: "Congregações", icon: "M12 2v5M10 4h4M5 21v-9l7-5 7 5v9M3 21h18M10 21v-4a2 2 0 0 1 4 0v4" },
  {
    href: "/pedidos",
    label: "Pedidos de oração",
    icon: "M11 3.5c-1.5.5-2 2-2.500 4.5L7 14l-4 3.500L6.500 21l4-3c.8-.6 1-1.3 1-2.500V4.500a.8.8 0 0 0-.5-1zM13 3.500c1.500.5 2 2 2.500 4.500L17 14l4 3.500-3.500 3.500-4-3c-.8-.6-1-1.3-1-2.500V4.500a.8.8 0 0 1 .5-1z",
  },
  {
    href: "/ofertas",
    label: "Dízimos e ofertas",
    icon: "M12 11C8 8.500 7 6 8.500 4.500S11 4 12 6c1-2 2-3 3.500-1.500S16 8.500 12 11zM3 15h4l4 1h3a1.500 1.500 0 0 1 0 3h-4M16 17.500l3-1.500a1.500 1.500 0 0 1 1.500 2.500L15 22H8l-2-1H3",
  },
];

// Abaixo de 900 px: links em coluna com 48 px; acima, linha como antes.
const linkClass =
  "inline-flex min-h-12 w-full items-center gap-3 min-[900px]:flex-col min-[900px]:justify-center min-[900px]:gap-1 rounded-[10px] px-3 text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 min-[900px]:min-h-11 min-[900px]:w-auto min-[900px]:text-[0.95rem]";

const authClass =
  "inline-flex min-h-12 w-full items-center justify-center rounded-[10px] border border-white/40 px-4 text-base font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 min-[900px]:min-h-11 min-[900px]:w-auto";

// Painel mobile: abre com uma transição curta (desligada em prefers-reduced-motion).
const navPanelTransition =
  "transition-[opacity,translate,display] duration-200 transition-discrete starting:opacity-0 starting:-translate-y-2 motion-reduce:transition-none motion-reduce:starting:opacity-100 motion-reduce:starting:translate-y-0";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, loading } = useAuth();
  const current = pathname.replace(/\/$/, "") || "/";

  const [open, setOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  const [destaque, setDestaque] = useState(false); // contorno do menu piscando
  const btnRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const authRef = useRef<HTMLDivElement>(null);

  // Fecha o menu ao mudar de rota (ajuste de estado durante a renderização, sem efeito).
  if (pathname !== menuPath) {
    setMenuPath(pathname);
    setOpen(false);
  }

  // Esc, toque/clique fora do painel e do botão ☰ fecham o menu.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    }
    function onDown(e: PointerEvent) {
      const target = e.target as Node;
      const inside = [btnRef, navRef, authRef].some((r) => r.current?.contains(target));
      if (!inside) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Faz o contorno do menu piscar; no celular, abre o menu antes.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function onShow() {
      if (!window.matchMedia("(min-width: 900px)").matches) {
        setOpen(true);
        btnRef.current?.focus();
      }
      clearTimeout(timer);
      setDestaque(true);
      timer = setTimeout(() => setDestaque(false), 4200); // 6 piscadas
    }
    window.addEventListener(SHOW_MENU_EVENT, onShow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(SHOW_MENU_EVENT, onShow);
    };
  }, []);

  async function handleSignOut() {
    setOpen(false);
    await signOutUser();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-linear-to-b from-navy/95 to-navy-2/95 text-white shadow-lg backdrop-blur-md paisagem:max-h-svh paisagem:overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center gap-x-3 gap-y-0 px-3 py-3 paisagem:py-1 min-[900px]:gap-x-4 min-[900px]:gap-y-3 min-[900px]:px-4">
        <Link
          href="/"
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
        >
          <img
            src={asset("/logoADI.png")}
            alt=""
            width={56}
            height={56}
            className="h-10 w-10 shrink-0 paisagem:h-8 paisagem:w-8 min-[900px]:h-14 min-[900px]:w-14 min-[900px]:paisagem:h-10 min-[900px]:paisagem:w-10"
          />
          <span className="min-w-0">
            <span className="font-title block truncate text-base leading-tight font-bold sm:text-lg min-[900px]:overflow-visible min-[900px]:whitespace-normal">
              <span className="min-[480px]:hidden">AD Itajubá - Missão</span>
              <span className="hidden min-[480px]:inline">{siteConfig.churchName}</span>
            </span>
            <span className="hidden text-xs leading-snug text-white/80 min-[900px]:block sm:text-sm">
              {siteConfig.slogan}
            </span>
          </span>
        </Link>

        <button
          ref={btnRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="menu-principal"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          className="inline-flex h-11 w-11 shrink-0 paisagem:h-10 paisagem:min-h-10 items-center justify-center rounded-[10px] border border-white/40 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 min-[900px]:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            {open ? (
              <>
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>

        <nav
          id="menu-principal"
          ref={navRef}
          aria-label="Navegação principal"
          className={`order-last w-full bg-navy px-2 pt-2 min-[900px]:order-none min-[900px]:block min-[900px]:w-auto min-[900px]:bg-transparent min-[900px]:p-0 ${
            open ? "block" : "hidden"
          } ${destaque ? "menu-destaque" : ""} ${navPanelTransition}`}
        >
          <ul className="flex flex-col gap-1 pb-2 min-[900px]:flex-row min-[900px]:flex-wrap min-[900px]:items-center min-[900px]:pb-0">
            {MENU.map((item) => {
              const isCurrent = item.href === current;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`${linkClass} ${isCurrent ? "bg-white/15 text-gold" : ""}`}
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                      <path d={item.icon} />
                    </svg>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div
          ref={authRef}
          className={`order-last flex w-full flex-col gap-2 bg-navy px-2 pb-3 min-[900px]:order-none min-[900px]:flex min-[900px]:w-auto min-[900px]:shrink-0 min-[900px]:flex-row min-[900px]:items-center min-[900px]:bg-transparent min-[900px]:p-0 ${
            open ? "flex" : "hidden"
          }`}
        >
          {loading ? null : profile ? (
            <>
              <Link href="/admin" onClick={() => setOpen(false)} className={authClass}>
                Painel
              </Link>
              <button type="button" onClick={handleSignOut} className={authClass}>
                Sair
              </button>
            </>
          ) : (
            <Link href="/login" onClick={() => setOpen(false)} className={authClass}>
              Login
            </Link>
          )}
          <SocialLinks className="justify-center pt-1 min-[900px]:hidden" />
        </div>
      </div>
    </header>
  );
}
