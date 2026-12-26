"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { BookingStatus, Role } from "@/generated/prisma/enums";
import { href } from "@/i18n/routes";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth/password";
import { EDITOR_MODULES } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { env, mailConfigured } from "@/lib/env";
import { sendMail } from "@/lib/mail";
import { storage } from "@/lib/storage";
import { BOOKING_STATUS } from "./labels";
import type { AdminState } from "./content-actions";
import type { AdminErrors } from "./parse";

// ─── Bookings ───────────────────────────────────────────────────────────────

export async function setBookingStatus(id: string, _: AdminState, form: FormData): Promise<AdminState> {
  const user = await requirePermission("bookings", "edit");
  const status = z.enum(BookingStatus).safeParse(form.get("status"));
  if (!status.success) return { error: "Statut inconnu." };
  const booking = await db.bookingRequest.update({ where: { id }, data: { status: status.data } });
  await audit({ user, action: "update", entity: "booking", entityId: id, summary: `${booking.reference} : ${BOOKING_STATUS[status.data]}` });
  revalidatePath("/admin", "layout");
  return { ok: "Statut enregistré." };
}

export async function addBookingNote(id: string, _: AdminState, form: FormData): Promise<AdminState> {
  const user = await requirePermission("bookings", "edit");
  const text = String(form.get("text") ?? "").trim();
  if (!text || text.length > 5000) return { error: "Écrivez une note de 5 000 caractères au maximum." };
  const note = await db.bookingNote.create({ data: { bookingId: id, authorId: user.id, text }, include: { booking: true } });
  await audit({ user, action: "create", entity: "booking", entityId: id, summary: `Note interne sur ${note.booking.reference}` });
  revalidatePath(`/admin/bookings/${id}`);
  return { ok: "Note ajoutée." };
}

export async function deleteBooking(id: string): Promise<AdminState> {
  const user = await requirePermission("bookings", "delete");
  const booking = await db.bookingRequest.delete({ where: { id } });
  await audit({ user, action: "delete", entity: "booking", entityId: id, summary: `Demande ${booking.reference} supprimée` });
  redirect("/admin/bookings?deleted=1");
}

// ─── Messages ───────────────────────────────────────────────────────────────

export async function toggleMessage(id: string, handled: boolean) {
  await requirePermission("messages", "edit");
  await db.contactMessage.update({ where: { id }, data: { handled } });
  revalidatePath("/admin/messages");
}

export async function deleteMessage(id: string): Promise<AdminState> {
  const user = await requirePermission("messages", "delete");
  await db.contactMessage.delete({ where: { id } });
  await audit({ user, action: "delete", entity: "message", entityId: id, summary: "Message supprimé" });
  revalidatePath("/admin/messages");
  return { ok: "Message supprimé." };
}

// ─── Fichiers ───────────────────────────────────────────────────────────────

export async function updateMedia(id: string, _: AdminState, form: FormData): Promise<AdminState> {
  await requirePermission("media", "edit");
  const text = (name: string) => String(form.get(name) ?? "").trim().slice(0, 300);
  const sourceUrl = text("sourceUrl");
  if (sourceUrl && !/^https?:\/\//.test(sourceUrl)) return { error: "Le lien doit commencer par https://" };
  await db.media.update({ where: { id }, data: { sourceUrl, altFr: text("altFr"), altEn: text("altEn"), credit: text("credit") } });
  revalidatePath("/[locale]", "layout");
  return { ok: "Description enregistrée." };
}

export async function deleteMedia(id: string): Promise<AdminState> {
  const user = await requirePermission("media", "delete");
  const media = await db.media.findUnique({ where: { id }, include: { _count: true } });
  if (!media) return { error: "Ce fichier n’existe plus." };
  const site = JSON.stringify(await db.siteContent.findMany());
  if (Object.values(media._count).some(Boolean) || site.includes(id)) return { error: "Ce fichier est utilisé par un contenu. Retirez-le d’abord de ce contenu." };
  await db.media.delete({ where: { id } });
  await storage.remove(media.key);
  await audit({ user, action: "delete", entity: "media", entityId: id, summary: media.originalName });
  revalidatePath("/admin/media");
  return { ok: "Fichier supprimé." };
}

// ─── Newsletter ─────────────────────────────────────────────────────────────

const newsletterFields = z.object({
  subjectFr: z.string().trim().min(1, "Ce champ est obligatoire.").max(200), subjectEn: z.string().trim().max(200),
  bodyFr: z.string().trim().min(1, "Ce champ est obligatoire.").max(20_000), bodyEn: z.string().trim().max(20_000),
});

export async function saveNewsletter(id: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  const user = await requirePermission("newsletter", "edit");
  const parsed = newsletterFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Certains champs sont à corriger.", errors: flat(parsed.error) };
  if (!id) {
    const created = await db.newsletter.create({ data: parsed.data });
    await audit({ user, action: "create", entity: "newsletter", entityId: created.id, summary: created.subjectFr });
    redirect(`/admin/newsletter/${created.id}?created=1`);
  }
  const { count } = await db.newsletter.updateMany({ where: { id, status: "DRAFT" }, data: parsed.data });
  if (!count) return { error: "Un envoi commencé ne se modifie plus." };
  revalidatePath(`/admin/newsletter/${id}`);
  return { ok: "Brouillon enregistré." };
}

export type SendProgress = { sent: number; remaining: number; failed: number; error?: string };
const BATCH = 20;

/** Envoie un lot. L'interface rappelle cette action jusqu'à épuisement : pas de limite de durée côté hébergeur. */
export async function sendNewsletterBatch(id: string): Promise<SendProgress> {
  const user = await requirePermission("newsletter", "publish");
  const zero = { sent: 0, remaining: 0, failed: 0 };
  if (!mailConfigured) return { ...zero, error: "L’envoi d’e-mails n’est pas configuré sur ce serveur (variables SMTP)." };
  const letter = await db.newsletter.findUnique({ where: { id } });
  if (!letter || letter.status === "SENT") return { ...zero, error: "Cette newsletter est déjà envoyée." };
  const pending = { status: "ACTIVE" as const, deliveries: { none: { newsletterId: id } } };
  const batch = await db.subscriber.findMany({ where: pending, take: BATCH, orderBy: { id: "asc" } });
  if (!batch.length && letter.status === "DRAFT") return { ...zero, error: "Aucun abonné confirmé pour le moment." };
  if (letter.status === "DRAFT") {
    await db.newsletter.update({ where: { id }, data: { status: "SENDING" } });
    await audit({ user, action: "send", entity: "newsletter", entityId: id, summary: `Envoi lancé : ${letter.subjectFr}` });
  }
  let sent = 0;
  let failed = 0;
  for (const s of batch) {
    // La ligne est réservée avant l'envoi : la contrainte d'unicité interdit tout doublon entre deux onglets.
    const slot = await db.newsletterDelivery.create({ data: { newsletterId: id, subscriberId: s.id, status: "FAILED" } }).catch(() => null);
    if (!slot) continue;
    const en = s.locale === "en" && letter.bodyEn;
    const leave = `${env.siteUrl}${href(en ? "en" : "fr", "newsletter", "leave")}?token=${s.token}`;
    const status = await sendMail({
      to: s.email, subject: (en && letter.subjectEn) || letter.subjectFr,
      text: `${en || letter.bodyFr}\n\n—\n${en ? "Unsubscribe" : "Se désinscrire"} : ${leave}`,
      headers: { "List-Unsubscribe": `<${env.siteUrl}/api/newsletter/unsubscribe?token=${s.token}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
    await db.newsletterDelivery.update({ where: { id: slot.id }, data: { status } });
    if (status === "SENT") sent++; else failed++;
  }
  const remaining = await db.subscriber.count({ where: pending });
  if (!remaining) await db.newsletter.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
  revalidatePath(`/admin/newsletter/${id}`);
  return { sent, failed, remaining };
}

export async function deleteNewsletter(id: string): Promise<AdminState> {
  const user = await requirePermission("newsletter", "delete");
  const { count } = await db.newsletter.deleteMany({ where: { id, status: "DRAFT" } });
  if (!count) return { error: "Seul un brouillon peut être supprimé." };
  await audit({ user, action: "delete", entity: "newsletter", entityId: id, summary: "Brouillon supprimé" });
  redirect("/admin/newsletter");
}

export async function deleteSubscriber(id: string): Promise<AdminState> {
  const user = await requirePermission("newsletter", "delete");
  await db.subscriber.delete({ where: { id } });
  await audit({ user, action: "delete", entity: "subscriber", entityId: id, summary: "Abonné effacé" });
  revalidatePath("/admin/newsletter");
  return { ok: "Abonné effacé." };
}

// ─── Utilisateurs ───────────────────────────────────────────────────────────

const userFields = z.object({
  name: z.string().trim().min(1, "Ce champ est obligatoire.").max(120),
  email: z.string().trim().toLowerCase().pipe(z.email("Indiquez une adresse valide.")),
  role: z.enum(Role, "Choisissez un rôle."),
  modules: z.array(z.enum(EDITOR_MODULES as [string, ...string[]])),
});
const flat = (error: z.ZodError): AdminErrors => Object.fromEntries(error.issues.map((i) => [String(i.path[0]), i.message]));
const parseUser = (form: FormData) => userFields.safeParse({ name: form.get("name"), email: form.get("email"), role: form.get("role"), modules: form.getAll("modules") });

export type UserState = AdminState & { password?: string };

export async function createUser(_: UserState, form: FormData): Promise<UserState> {
  const me = await requirePermission("users", "edit");
  const parsed = parseUser(form);
  if (!parsed.success) return { error: "Certains champs sont à corriger.", errors: flat(parsed.error) };
  if (await db.user.findUnique({ where: { email: parsed.data.email } })) return { error: "Un compte utilise déjà cette adresse.", errors: { email: "Adresse déjà utilisée." } };
  const password = randomBytes(12).toString("base64url");
  const user = await db.user.create({ data: { ...parsed.data, passwordHash: await hashPassword(password) } });
  await audit({ user: me, action: "create", entity: "user", entityId: user.id, summary: `Compte ${user.email} (${user.role})` });
  revalidatePath("/admin/users");
  return { ok: `Compte créé pour ${user.email}.`, password };
}

/** Il doit toujours rester un super administrateur actif, sans quoi plus personne ne gère les accès. */
const isLastAdmin = async (id: string) => !(await db.user.count({ where: { role: "SUPER_ADMIN", active: true, id: { not: id } } }));

export async function updateUser(id: string, _: UserState, form: FormData): Promise<UserState> {
  const me = await requirePermission("users", "edit");
  const parsed = parseUser(form);
  if (!parsed.success) return { error: "Certains champs sont à corriger.", errors: flat(parsed.error) };
  const active = form.get("active") === "on";
  const before = await db.user.findUnique({ where: { id } });
  if (!before) return { error: "Ce compte n’existe plus." };
  if (id === me.id && !active) return { error: "Vous ne pouvez pas désactiver votre propre compte." };
  if (before.role === "SUPER_ADMIN" && (parsed.data.role !== "SUPER_ADMIN" || !active) && (await isLastAdmin(id))) return { error: "Il doit rester au moins un super administrateur actif." };
  const same = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (same && same.id !== id) return { error: "Un compte utilise déjà cette adresse." };
  await db.user.update({ where: { id }, data: { ...parsed.data, active } });
  if (!active) await db.session.deleteMany({ where: { userId: id } });
  await audit({ user: me, action: "update", entity: "user", entityId: id, summary: `${parsed.data.email} : ${parsed.data.role}${active ? "" : ", désactivé"}` });
  revalidatePath("/admin/users");
  return { ok: "Compte enregistré." };
}

export async function resetUserPassword(id: string, _: UserState): Promise<UserState> {
  const me = await requirePermission("users", "edit");
  const password = randomBytes(12).toString("base64url");
  const user = await db.user.update({ where: { id }, data: { passwordHash: await hashPassword(password), mustChangePassword: true } });
  await db.session.deleteMany({ where: { userId: id } });
  await audit({ user: me, action: "update", entity: "user", entityId: id, summary: `Mot de passe réinitialisé : ${user.email}` });
  return { ok: `Nouveau mot de passe temporaire pour ${user.email}.`, password };
}
