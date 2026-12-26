import type { MetadataRoute } from "next";
import { href, locales, type RouteKey } from "@/i18n/routes";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const select = { slug: true, updatedAt: true };
  const [releases, articles, events] = await Promise.all([
    db.release.findMany({ where: { status: "PUBLISHED" }, select }),
    db.article.findMany({ where: { status: "PUBLISHED", publishedAt: { lte: new Date() } }, select }),
    db.event.findMany({ where: { status: { in: ["PUBLISHED", "CANCELLED"] } }, select }),
  ]);
  const entry = (route?: RouteKey, slug?: string, lastModified?: Date) => {
    const languages = Object.fromEntries(locales.map((l) => [l, env.siteUrl + href(l, route, slug)]));
    return locales.map((l) => ({ url: languages[l]!, lastModified, alternates: { languages } }));
  };
  return [
    ...entry(),
    ...(["biography", "music", "discography", "news", "events", "booking", "gallery", "press", "contact", "legal", "privacy"] as const).flatMap((r) => entry(r)),
    ...releases.flatMap((r) => entry("discography", r.slug, r.updatedAt)),
    ...articles.flatMap((a) => entry("news", a.slug, a.updatedAt)),
    ...events.flatMap((e) => entry("events", e.slug, e.updatedAt)),
  ];
}
