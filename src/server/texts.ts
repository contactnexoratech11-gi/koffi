import "server-only";
import { cache } from "react";
import { en } from "@/i18n/en";
import { fr, type Dictionary } from "@/i18n/fr";
import type { Locale } from "@/i18n/routes";
import { db } from "@/lib/db";
import { flatten, withOverrides } from "@/lib/texts";

export const baseTexts: Record<Locale, Dictionary> = { fr, en };
export const TEXTS_KEY = "texts";

/** Textes modifiés au back-office : { "fr.home.discover": "…" }. Le reste garde sa valeur d'origine. */
export const getOverrides = cache(async (): Promise<Record<string, string>> => {
  const row = await db.siteContent.findUnique({ where: { key: TEXTS_KEY } });
  return (row?.value as Record<string, string> | undefined) ?? {};
});

export const getDictionary = cache(async (locale: Locale): Promise<Dictionary> => withOverrides(baseTexts[locale], locale, await getOverrides()));
export const textsOf = (locale: Locale) => flatten(baseTexts[locale]);
