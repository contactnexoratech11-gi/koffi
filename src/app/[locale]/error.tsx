"use client";

import { usePathname } from "next/navigation";
import { buttonClass } from "@/components/site/button";
import { en } from "@/i18n/en";
import { fr } from "@/i18n/fr";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = usePathname().startsWith("/en") ? en : fr;
  return (
    <section role="alert" className="shell flex min-h-svh flex-col justify-center py-40">
      <h1 className="title-section">{t.common.errorTitle}</h1>
      <p className="lead my-8">{t.common.errorText}</p>
      <div><button type="button" onClick={reset} className={buttonClass()}>{t.common.retry}</button></div>
    </section>
  );
}
