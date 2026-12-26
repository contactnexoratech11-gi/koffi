import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { resolveLocale } from "@/i18n";
import { locales } from "@/i18n/routes";
import { env } from "@/lib/env";
import { pageMeta } from "@/lib/seo";
import { getSite } from "@/server/content";
import { fontClass } from "@/styles/fonts";
import "@/styles/globals.css";

// Pages mises en cache ; toute modification du back-office les régénère aussitôt.
export const revalidate = 600;
export const generateStaticParams = () => locales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: "#080808" };

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  const hero = await getSite("hero");
  return {
    metadataBase: new URL(env.siteUrl),
    ...pageMeta({ locale, description: (locale === "en" && hero.introEn) || hero.introFr }),
    title: { default: `Koffi Olomidé | ${t.nav.home}`, template: "%s | Koffi Olomidé" },
  };
}

export default async function SiteLayout({ children, params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return (
    <html lang={locale} className={fontClass}>
      <body className="overflow-x-clip">
        <a href="#main" className="fixed left-4 top-4 z-50 -translate-y-24 bg-leaf px-5 py-3 text-ink focus:translate-y-0">{t.common.skip}</a>
        <Header locale={locale} nav={t.nav} common={t.common} />
        <main id="main">{children}</main>
        <Footer locale={locale} />
        {env.plausible.domain && <Script defer data-domain={env.plausible.domain} src="https://plausible.io/js/script.js" />}
      </body>
    </html>
  );
}
