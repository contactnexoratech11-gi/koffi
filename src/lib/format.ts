import type { Locale } from "@/i18n/routes";

const tag = (locale: Locale) => (locale === "fr" ? "fr-FR" : "en-GB");

export const formatDate = (date: Date, locale: Locale = "fr", options: Intl.DateTimeFormatOptions = { dateStyle: "long" }) =>
  new Intl.DateTimeFormat(tag(locale), { timeZone: "UTC", ...options }).format(date);

export const formatPrice = (value: number, currency: string, locale: Locale) => {
  try {
    return new Intl.NumberFormat(tag(locale), { style: "currency", currency, minimumFractionDigits: 0 }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
};

/** Jour courant à minuit UTC, comparable aux colonnes DATE. */
export const today = () => new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export const slugify = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "sans-titre";

export type Video = { provider: "youtube" | "vimeo"; id: string; embed: string; thumbnail: string | null };

export function parseVideo(url: string): Video | null {
  const yt = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#/].*)?$/.exec(url);
  if (yt?.[1]) return { provider: "youtube", id: yt[1], embed: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`, thumbnail: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` };
  const vimeo = /^https:\/\/(?:www\.)?vimeo\.com\/(\d+)(?:[?#/].*)?$/.exec(url);
  if (vimeo?.[1]) return { provider: "vimeo", id: vimeo[1], embed: `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`, thumbnail: null };
  return null;
}

/** JSON-LD : neutralise </script> dans les contenus saisis. */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

/** Cellule CSV : guillemets et neutralisation des formules de tableur. */
export function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
