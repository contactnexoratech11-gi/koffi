"use client";

import { usePathname } from "next/navigation";
import { ButtonLink } from "@/components/site/button";
import { en } from "@/i18n/en";
import { fr } from "@/i18n/fr";

export default function NotFound() {
  const locale = usePathname().startsWith("/en") ? "en" : "fr";
  const t = locale === "en" ? en : fr;
  return (
    <section className="shell flex min-h-svh flex-col justify-center py-40">
      <h1 className="title-section max-w-[14ch]">{t.common.notFoundTitle}</h1>
      <p className="lead my-8">{t.common.notFoundText}</p>
      <div><ButtonLink href={`/${locale}`}>{t.nav.home}</ButtonLink></div>
    </section>
  );
}
