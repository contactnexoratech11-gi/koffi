import { notFound } from "next/navigation";
import { getDictionary } from "@/server/texts";
import { isLocale, type Locale } from "./routes";

export async function resolveLocale(params: Promise<{ locale: string }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { locale, t: await getDictionary(locale) };
}

/** Champ bilingue : l'anglais absent retombe sur le français. */
export function pick<K extends string>(row: Record<`${K}Fr` | `${K}En`, string>, key: K, locale: Locale): string {
  return (locale === "en" && row[`${key}En`]) || row[`${key}Fr`];
}
