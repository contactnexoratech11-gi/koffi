"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { TEXTS_KEY, textsOf } from "@/server/texts";
import type { AdminState } from "./content-actions";
import { TEXT_SECTIONS } from "./text-sections";

const MAX = 600;

/** N'enregistre que les écarts : un champ vidé ou remis à l'identique reprend le texte d'origine. */
export async function saveTexts(section: string, _: AdminState, form: FormData): Promise<AdminState> {
  const user = await requirePermission("site", "edit");
  if (!Object.hasOwn(TEXT_SECTIONS, section)) return { error: "Rubrique inconnue." };
  const changes: Record<string, string | null> = {};
  const errors: Record<string, string> = {};
  for (const locale of ["fr", "en"] as const) {
    for (const [path, original] of Object.entries(textsOf(locale))) {
      if (!path.startsWith(`${section}.`)) continue;
      const name = `${locale}.${path}`;
      const value = form.get(name);
      if (typeof value !== "string") continue;
      const text = value.replace(/\r\n/g, "\n").trim();
      if (text.length > MAX) errors[name] = `${MAX} caractères au maximum.`;
      changes[name] = text && text !== original ? text : null;
    }
  }
  if (Object.keys(errors).length) return { error: "Certains champs sont à corriger.", errors };
  await db.$transaction(async (tx) => {
    const row = await tx.siteContent.findUnique({ where: { key: TEXTS_KEY } });
    const merged = { ...((row?.value as Record<string, string> | undefined) ?? {}), ...changes };
    const value = Object.fromEntries(Object.entries(merged).filter(([, v]) => v)) as Record<string, string>;
    await tx.siteContent.upsert({ where: { key: TEXTS_KEY }, create: { key: TEXTS_KEY, value }, update: { value } });
  });
  await audit({ user, action: "update", entity: "site", entityId: TEXTS_KEY, summary: `Textes du site : ${TEXT_SECTIONS[section]}` });
  revalidatePath("/[locale]", "layout");
  return { ok: "Textes enregistrés et publiés." };
}
