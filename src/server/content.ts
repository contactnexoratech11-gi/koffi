import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { today } from "@/lib/format";
import { siteDefaults, type SiteContentOf, type SiteKey } from "@/lib/site-content";
import type { Prisma } from "@/generated/prisma/client";

/** Lectures publiques : seuls les contenus publiés sortent d'ici. */

export const getSite = cache(async <K extends SiteKey>(key: K): Promise<SiteContentOf<K>> => {
  const row = await db.siteContent.findUnique({ where: { key } });
  return { ...siteDefaults[key], ...((row?.value as object | undefined) ?? {}) };
});

/** Mentions exigées par les licences des photographies, regroupées dans les mentions légales. */
export const getPhotoCredits = cache(async () => db.media.findMany({ where: { credit: { not: "" } }, distinct: ["credit"], select: { credit: true, sourceUrl: true }, orderBy: { credit: "asc" } }));
export const getMedia = cache(async (id: string) => (id ? db.media.findUnique({ where: { id } }) : null));

export type Track = { title: string; duration: string };
export type Link = { label: string; url: string };

const published = { status: "PUBLISHED" } as const;
const releaseInclude = { cover: true } satisfies Prisma.ReleaseInclude;

const shapeRelease = (r: Prisma.ReleaseGetPayload<{ include: typeof releaseInclude }>) => ({
  ...r,
  tracks: r.tracks as Track[],
  links: r.links as Link[],
});
export type Release = ReturnType<typeof shapeRelease>;

export const getReleases = cache(async () =>
  (await db.release.findMany({ where: published, include: releaseInclude, orderBy: [{ year: "desc" }, { title: "asc" }] })).map(shapeRelease),
);

export const getRelease = cache(async (slug: string) => {
  const row = await db.release.findFirst({ where: { slug, ...published }, include: releaseInclude });
  return row && shapeRelease(row);
});

const articleInclude = { image: true, category: true } satisfies Prisma.ArticleInclude;
export type Article = Prisma.ArticleGetPayload<{ include: typeof articleInclude }>;
const visibleArticle = () => ({ ...published, publishedAt: { lte: new Date() } }) satisfies Prisma.ArticleWhereInput;

export const getLatestArticles = (take: number) =>
  db.article.findMany({ where: visibleArticle(), include: articleInclude, orderBy: { publishedAt: "desc" }, take });

export const NEWS_PAGE_SIZE = 9;
export async function searchArticles({ q, category, page }: { q: string; category: string; page: number }) {
  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.ArticleWhereInput = {
    ...visibleArticle(),
    ...(category && { category: { slug: category } }),
    ...(q && { OR: [{ titleFr: contains }, { titleEn: contains }, { summaryFr: contains }, { summaryEn: contains }, { bodyFr: contains }, { bodyEn: contains }] }),
  };
  const [items, total] = await Promise.all([
    db.article.findMany({ where, include: articleInclude, orderBy: { publishedAt: "desc" }, skip: (page - 1) * NEWS_PAGE_SIZE, take: NEWS_PAGE_SIZE }),
    db.article.count({ where }),
  ]);
  return { items, pages: Math.max(1, Math.ceil(total / NEWS_PAGE_SIZE)) };
}

export const getArticle = cache((slug: string) => db.article.findFirst({ where: { slug, ...visibleArticle() }, include: articleInclude }));

export async function getRelatedArticles(article: Article) {
  const base = { ...visibleArticle(), id: { not: article.id } };
  const same = article.categoryId
    ? await db.article.findMany({ where: { ...base, categoryId: article.categoryId }, include: articleInclude, orderBy: { publishedAt: "desc" }, take: 3 })
    : [];
  if (same.length === 3) return same;
  const others = await db.article.findMany({
    where: { ...base, id: { notIn: [article.id, ...same.map((a) => a.id)] } },
    include: articleInclude, orderBy: { publishedAt: "desc" }, take: 3 - same.length,
  });
  return [...same, ...others];
}

export const getArticleCategories = () =>
  db.articleCategory.findMany({ where: { articles: { some: visibleArticle() } }, orderBy: { nameFr: "asc" } });

const eventInclude = { poster: true, tiers: { orderBy: { position: "asc" } } } satisfies Prisma.EventInclude;
export type EventItem = Prisma.EventGetPayload<{ include: typeof eventInclude }>;
const visibleEvent = { status: { in: ["PUBLISHED", "CANCELLED"] } } satisfies Prisma.EventWhereInput;

export const getUpcomingEvents = (take?: number) =>
  db.event.findMany({ where: { ...visibleEvent, date: { gte: today() } }, include: eventInclude, orderBy: { date: "asc" }, take });

export async function searchEvents({ past, country, from, to }: { past: boolean; country: string; from: Date | null; to: Date | null }) {
  const scope = { ...visibleEvent, date: past ? { lt: today() } : { gte: today() } };
  const [items, countries] = await Promise.all([
    db.event.findMany({
      where: { AND: [scope, { ...(country && { country }), date: { ...(from && { gte: from }), ...(to && { lte: to }) } }] },
      include: eventInclude, orderBy: { date: past ? "desc" : "asc" }, take: 100,
    }),
    db.event.findMany({ where: scope, distinct: ["country"], select: { country: true }, orderBy: { country: "asc" } }),
  ]);
  return { items, countries: countries.map((c) => c.country) };
}

export const getEvent = cache((slug: string) => db.event.findFirst({ where: { slug, ...visibleEvent }, include: eventInclude }));

const galleryInclude = { image: true, category: true } satisfies Prisma.GalleryItemInclude;
export type GalleryEntry = Prisma.GalleryItemGetPayload<{ include: typeof galleryInclude }>;
export const getGallery = (take?: number) =>
  db.galleryItem.findMany({ where: published, include: galleryInclude, orderBy: [{ position: "asc" }, { createdAt: "desc" }], take });
export const getGalleryCategories = () =>
  db.galleryCategory.findMany({ where: { items: { some: published } }, orderBy: { position: "asc" } });

export const getTimeline = () => db.timelineEntry.findMany({ where: published, include: { image: true }, orderBy: [{ year: "asc" }, { createdAt: "asc" }] });
export const getPartners = () => db.partner.findMany({ where: published, include: { logo: true }, orderBy: [{ position: "asc" }, { name: "asc" }] });
export const getPressItems = () => db.pressItem.findMany({ where: published, include: { file: true }, orderBy: { publishedAt: "desc" } });
