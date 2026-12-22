"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOutUser, useAuth } from "@/components/AuthProvider";
import SocialLinks from "@/components/SocialLinks";
import { asset } from "@/lib/asset";
import { ICONS, SHOW_MENU_EVENT } from "@/lib/menu";
import { siteConfig } from "@/lib/site-config";

const MENU = [
  { href: "/", label: "Início", icon: ICONS.inicio },
  { href: "/calendario", label: "Calendário", icon: ICONS.calendario },
  { href: "/congregacoes", label: "Congregações", icon: ICONS.congregacoes },
  {
    href: "/pedidos",
    label: "Pedidos de oração",
    icon: ICONS.pedidos,
  },
  {
    href: "/ofertas",
    label: "Dízimos e ofertas",
    icon: ICONS.ofertas,
  },
];

// Abaixo de 1024 px: links em coluna com 48 px; acima, linha como antes.
const linkClass =
  "inline-flex min-h-12 w-full items-center gap-3 lg:flex-col lg:justify-center lg:gap-1 rounded-[10px] px-3 lg:px-2 xl:px-3 text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 lg:min-h-11 lg:w-auto lg:text-sm xl:text-[0.95rem]";

const authClass =
  "inline-flex min-h-12 w-full items-center justify-center rounded-[10px] border border-white/40 px-4 lg:px-3 xl:px-4 text-base font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 lg:min-h-11 lg:w-auto";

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
      if (!window.matchMedia("(min-width: 64rem)").matches) {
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
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-0 px-3 py-3 paisagem:py-1 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:py-2 lg:px-4 xl:gap-x-4 xl:px-6">
        <Link
          href="/"
          className="flex min-w-0 flex-1 items-center gap-3 lg:justify-self-start lg:gap-2 xl:gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
        >
          <img
            src={asset("/logoADI.png")}
            alt=""
            width={56}
            height={56}
            className="h-10 w-10 shrink-0 paisagem:h-8 paisagem:w-8 lg:h-11 lg:w-11 lg:paisagem:h-10 lg:paisagem:w-10"
          />
          <span className="min-w-0">
            <span className="font-title block truncate text-base leading-tight font-bold sm:text-lg lg:text-sm xl:text-base 2xl:text-lg">
              <span className="min-[480px]:hidden">AD Itajubá - Missão</span>
              <span className="hidden min-[480px]:inline lg:hidden 2xl:inline">{siteConfig.churchName}</span>
              {/* Com o menu no centro, o nome vai em duas linhas até sobrar espaço (1536 px). */}
              <span className="hidden lg:block 2xl:hidden">
                <span className="block">Assembleia de Deus</span>
                de Itajubá - Missão
              </span>
            </span>
            <span className="hidden truncate text-xs leading-snug text-white/80 2xl:block">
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
          className="inline-flex h-11 w-11 shrink-0 paisagem:h-10 paisagem:min-h-10 items-center justify-center rounded-[10px] border border-white/40 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 lg:hidden"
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
          className={`order-last w-full bg-navy px-2 pt-2 lg:order-none lg:block lg:w-auto lg:bg-transparent lg:p-0 ${
            open ? "block" : "hidden"
          } ${destaque ? "menu-destaque" : ""} ${navPanelTransition}`}
        >
          <ul className="flex flex-col gap-1 pb-2 lg:flex-row lg:flex-wrap lg:items-center lg:pb-0">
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
          className={`order-last flex w-full flex-col gap-2 bg-navy px-2 pb-3 lg:order-none lg:flex lg:w-auto lg:justify-self-end lg:flex-row lg:items-center lg:bg-transparent lg:p-0 ${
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
          <SocialLinks className="justify-center pt-1 lg:hidden" />
        </div>
      </div>
    </header>
  );
}
