"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { can } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import { Prisma } from "@/generated/prisma/client";
import { parseFields, type AdminErrors } from "./parse";
import { delegate } from "./query";
import { getResource, sitePages } from "./resources";

export type AdminState = { ok?: string; error?: string; errors?: AdminErrors };

const refreshSite = () => {
  revalidatePath("/[locale]", "layout");
  revalidatePath("/sitemap.xml");
};

async function uniqueSlug(model: Parameters<typeof delegate>[0], text: string) {
  const base = slugify(text);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await delegate(model).findFirst({ where: { slug } }))) return slug;
  }
}

export async function saveContent(key: string, id: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  const resource = getResource(key);
  if (!resource) return { error: "Module inconnu." };
  const user = await requirePermission(resource.module, "edit");
  const parsed = parseFields(resource.fields, form);
  if (!parsed.ok) return { error: "Certains champs sont à corriger.", errors: parsed.errors };
  const { tiers, ...data } = parsed.data;

  if (key === "gallery") {
    if (data.kind === "IMAGE" && !data.imageId) return { error: "Certains champs sont à corriger.", errors: { imageId: "Ajoutez l’image." } };
    if (data.kind === "VIDEO" && !data.videoUrl) return { error: "Certains champs sont à corriger.", errors: { videoUrl: "Ajoutez le lien de la vidéo." } };
  }

  const existing = id ? await delegate(resource.model).findFirst({ where: { id } }) : null;
  if (id && !existing) return { error: "Ce contenu n’existe plus." };

  // Un éditeur n'influe jamais sur la publication : ses créations restent en brouillon.
  if (resource.statuses && can(user, resource.module, "publish")) {
    const status = String(form.get("status"));
    if (!resource.statuses.some(([v]) => v === status)) return { error: "Statut inconnu." };
    data.status = status;
  }
  if (!existing && resource.slugFrom) data.slug = await uniqueSlug(resource.model, String(data[resource.slugFrom]));

  let savedId: string;
  try {
    savedId = await db.$transaction(async (tx) => {
      const table = delegate(resource.model, tx);
      const row = existing ? await table.update({ where: { id: existing.id }, data }) : await table.create({ data });
      if (Array.isArray(tiers)) {
        const rows = (tiers as Record<string, string>[]).map((t, position) => ({
          id: t.id, position, name: t.name!, currency: t.currency!.toUpperCase() || "USD", url: t.url!,
          price: t.price ? new Prisma.Decimal(t.price.replace(",", ".")) : null, availability: t.availability as "AVAILABLE",
        }));
        const known = new Set((await tx.ticketTier.findMany({ where: { eventId: row.id }, select: { id: true } })).map((t) => t.id));
        const kept = rows.filter((t) => t.id && known.has(t.id));
        await tx.ticketTier.deleteMany({ where: { eventId: row.id, id: { notIn: kept.map((t) => t.id!) } } });
        for (const { id: tierId, ...tier } of rows) {
          if (tierId && known.has(tierId)) await tx.ticketTier.update({ where: { id: tierId }, data: tier });
          else await tx.ticketTier.create({ data: { ...tier, eventId: row.id } });
        }
      }
      return row.id;
    });
  } catch (e) {
    console.error("[contenu]", e);
    return { error: "L’enregistrement a échoué. Vérifiez la saisie et réessayez." };
  }
  await audit({ user, action: existing ? "update" : "create", entity: key, entityId: savedId, summary: `${resource.singular} : ${String(data[resource.title])}${data.status && data.status !== existing?.status ? ` (${resource.statuses?.find(([v]) => v === data.status)?.[1]})` : ""}` });
  refreshSite();
  if (!existing) redirect(`/admin/c/${key}/${savedId}?created=1`);
  return { ok: "Modifications enregistrées." };
}

export async function deleteContent(key: string, id: string): Promise<AdminState> {
  const resource = getResource(key);
  if (!resource) return { error: "Module inconnu." };
  const user = await requirePermission(resource.module, "delete");
  const row = await delegate(resource.model).findFirst({ where: { id } });
  if (!row) return { error: "Ce contenu n’existe plus." };
  await delegate(resource.model).delete({ where: { id } });
  await audit({ user, action: "delete", entity: key, entityId: id, summary: `${resource.singular} : ${String(row[resource.title])}` });
  refreshSite();
  redirect(`/admin/c/${key}?deleted=1`);
}

export async function saveSitePage(key: keyof typeof sitePages, _: AdminState, form: FormData): Promise<AdminState> {
  const page = Object.hasOwn(sitePages, key) ? sitePages[key] : null;
  if (!page) return { error: "Page inconnue." };
  const user = await requirePermission(page.module, "edit");
  // Ces pages n'ont pas de brouillon : enregistrer, c'est publier.
  if (!can(user, page.module, "publish")) return { error: "Votre rôle ne permet pas de publier cette page. Transmettez votre texte à un responsable." };
  const parsed = parseFields(page.fields, form);
  if (!parsed.ok) return { error: "Certains champs sont à corriger.", errors: parsed.errors };
  const value = Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [k, v ?? ""])) as Prisma.InputJsonObject;
  await db.siteContent.upsert({ where: { key }, create: { key, value }, update: { value } });
  await audit({ user, action: "update", entity: "site", entityId: key, summary: page.title });
  refreshSite();
  return { ok: "Modifications enregistrées et publiées." };
}
