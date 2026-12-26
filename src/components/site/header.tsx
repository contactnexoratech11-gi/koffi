"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Magnetic } from "@/components/motion/magnetic";
import { href, switchLocale, type Locale, type RouteKey } from "@/i18n/routes";
import type { Dictionary } from "@/i18n/fr";

const main: RouteKey[] = ["biography", "music", "discography", "news", "events", "gallery", "press"];

export function Header({ locale, nav, common }: { locale: Locale; nav: Dictionary["nav"]; common: Dictionary["common"] }) {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const other: Locale = locale === "fr" ? "en" : "fr";

  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      setSolid(scrollY > 40);
      if (Math.abs(scrollY - last) > 6) {
        setHidden(scrollY > last && scrollY > 300);
        last = scrollY;
      }
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => menu.current?.close(), [pathname]);

  const active = (key: RouteKey) => pathname.startsWith(href(locale, key));
  const language = (
    <Link
      href={switchLocale(pathname, other)}
      hrefLang={other}
      lang={other}
      aria-label={common.language}
      onClick={() => { document.cookie = `ko_locale=${other}; path=/; max-age=31536000; samesite=lax`; }}
      className="inline-flex min-h-11 min-w-11 items-center justify-center uppercase hover:text-mint"
    >
      {other}
    </Link>
  );

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-[transform,background-color] duration-500 ease-stage focus-within:translate-y-0 ${hidden ? "-translate-y-full" : ""} ${solid ? "bg-ink/95" : ""}`}>
      <div className="shell flex h-20 items-center justify-between gap-6">
        <Link href={href(locale)} className="whitespace-nowrap font-display text-2xl tracking-tight hover:text-mint">
          Koffi <em>Olomidé</em>
        </Link>
        <nav aria-label={common.menu} className="hidden items-center gap-6 xl:flex">
          {main.map((key) => (
            <Link key={key} href={href(locale, key)} aria-current={active(key) ? "page" : undefined} className="py-2 text-[0.98rem] transition-colors hover:text-mint aria-[current=page]:text-leaf">
              {nav[key]}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="hidden sm:block">{language}</span>
          <span className="hidden sm:block">
            <Magnetic strength={0.2}>
              <Link href={href(locale, "booking")} className="inline-flex min-h-11 items-center border border-leaf/70 px-5 transition-colors hover:bg-leaf hover:text-ink">{nav.booking}</Link>
            </Magnetic>
          </span>
          <button type="button" onClick={() => menu.current?.showModal()} className="min-h-11 px-1 text-lg xl:hidden">{common.menu}</button>
        </div>
      </div>

      <dialog ref={menu} aria-label={common.menu} className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto fade-band text-white backdrop:bg-transparent">
        <div className="shell flex min-h-full flex-col pb-8">
          <div className="flex h-20 shrink-0 items-center justify-between">
            <span className="font-display text-2xl tracking-tight">Koffi <em>Olomidé</em></span>
            <button type="button" onClick={() => menu.current?.close()} className="min-h-11 text-lg">{common.close}</button>
          </div>
          <nav className="flex grow flex-col justify-center py-4">
            {([undefined, ...main, "booking", "contact"] as const).map((key) => (
              <Link key={key ?? "home"} href={href(locale, key)} onClick={() => menu.current?.close()} className="py-1.5 font-display text-[clamp(1.9rem,8.4vw,3.6rem)] leading-[1.05] tracking-tight hover:italic">
                {nav[key ?? "home"]}
              </Link>
            ))}
          </nav>
          <Link href={switchLocale(pathname, other)} lang={other} onClick={() => { document.cookie = `ko_locale=${other}; path=/; max-age=31536000; samesite=lax`; }} className="inline-flex min-h-11 items-center self-start underline underline-offset-4">
            {common.language}
          </Link>
        </div>
      </dialog>
    </header>
  );
}
