"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOutUser, useAuth } from "@/components/AuthProvider";
import { asset } from "@/lib/asset";
import { siteConfig } from "@/lib/site-config";

const MENU = [
  { href: "/", label: "Início" },
  { href: "/calendario", label: "Calendário" },
  { href: "/congregacoes", label: "Congregações" },
  { href: "/pedidos", label: "Pedidos de oração" },
  { href: "/ofertas", label: "Dízimos e ofertas" },
];

const linkClass =
  "inline-flex min-h-11 items-center rounded-[10px] px-3 text-[0.95rem] font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2";

const authClass =
  "inline-flex min-h-11 items-center justify-center rounded-[10px] border border-white/40 px-4 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 sm:text-base";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, loading } = useAuth();
  const current = pathname.replace(/\/$/, "") || "/";

  async function handleSignOut() {
    await signOutUser();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-linear-to-b from-navy/95 to-navy-2/95 text-white shadow-lg backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
        <Link
          href="/"
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
        >
          <img
            src={asset("/logoADI.png")}
            alt=""
            width={56}
            height={56}
            className="h-12 w-12 shrink-0 sm:h-14 sm:w-14"
          />
          <span className="min-w-0">
            <span className="font-title block text-base leading-tight font-bold sm:text-lg">
              {siteConfig.churchName}
            </span>
            <span className="block text-xs leading-snug text-white/80 sm:text-sm">
              {siteConfig.slogan}
            </span>
          </span>
        </Link>

        <nav
          aria-label="Navegação principal"
          className="order-last w-full min-[900px]:order-none min-[900px]:w-auto"
        >
          <ul className="flex flex-wrap items-center gap-1">
            {MENU.map((item) => {
              const isCurrent = item.href === current;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`${linkClass} ${isCurrent ? "bg-white/15 text-gold" : ""}`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {loading ? null : profile ? (
            <>
              <Link href="/admin" className={authClass}>
                Painel
              </Link>
              <button type="button" onClick={handleSignOut} className={authClass}>
                Sair
              </button>
            </>
          ) : (
            <Link href="/login" className={authClass}>
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
