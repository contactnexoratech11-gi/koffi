import type { Metadata } from "next";
import { href, locales, type Locale, type RouteKey } from "@/i18n/routes";
import { mediaUrl } from "./storage-url";

type Input = { locale: Locale; route?: RouteKey; slug?: string; title?: string; description?: string; image?: { key: string } | null; type?: "website" | "article"; index?: boolean };

export function pageMeta({ locale, route, slug, title, description, image, type = "website", index = true }: Input): Metadata {
  const url = href(locale, route, slug);
  const images = image ? [mediaUrl(image.key)] : [`/${locale}/og`];
  return {
    ...(title && { title }),
    ...(description && { description }),
    alternates: { canonical: url, languages: { ...Object.fromEntries(locales.map((l) => [l, href(l, route, slug)])), "x-default": href("fr", route, slug) } },
    openGraph: { type, url, locale: locale === "fr" ? "fr_FR" : "en_GB", siteName: "Koffi Olomidé", images, ...(title && { title }), ...(description && { description }) },
    twitter: { card: "summary_large_image", images },
    ...(!index && { robots: { index: false, follow: false } }),
  };
}
