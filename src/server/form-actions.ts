"use server";

import { randomBytes, randomInt } from "node:crypto";
import { after } from "next/server";
import { z } from "zod";
import { href, isLocale, type Locale } from "@/i18n/routes";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { env, mailConfigured } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { sendMail } from "@/lib/mail";
import { allow, clientFingerprint } from "@/lib/rate-limit";
import { bookingSchema, contactSchema, fieldErrors, newsletterSchema, type ErrorKey, type FieldErrors } from "@/lib/schemas";
import { getDictionary } from "@/server/texts";

export type FormState =
  | { status: "idle" }
  | { status: "error"; message: ErrorKey; fields?: FieldErrors }
  | { status: "done"; reference?: string; email?: string; mail: boolean };

const localeOf = (form: FormData): Locale => {
  const value = String(form.get("locale"));
  return isLocale(value) ? value : "fr";
};

/** Champ piège rempli, ou formulaire validé en moins de deux secondes : c'est un robot. */
const looksAutomated = (form: FormData) =>
  Boolean(form.get("website")) || !(Number(form.get("elapsed")) >= 2000);

const invalid = (error: z.ZodError): FormState => ({ status: "error", message: "check", fields: fieldErrors(error) });
const failed = (e: unknown): FormState => {
  console.error("[formulaire]", e);
  return { status: "error", message: "server" };
};

// Sans I, O, 0 ni 1 : une référence se dicte au téléphone.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newReference = () => `KO-${new Date().getUTCFullYear()}-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

const notifyManagement = async (subject: string, text: string, replyTo: string) => {
  for (const to of env.managementEmail.split(",").map((s) => s.trim()).filter(Boolean)) await sendMail({ to, subject, text, replyTo });
};

export async function submitBooking(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOf(form);
  const parsed = bookingSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  if (looksAutomated(form)) return { status: "error", message: "rate" };
  try {
    if (!(await allow(`booking:${await clientFingerprint()}`, 5, 3600))) return { status: "error", message: "rate" };
    const { consent: _consent, ...data } = parsed.data;
    const booking = await db.bookingRequest.create({ data: { ...data, locale, reference: newReference() } });
    await audit({ action: "create", entity: "booking", entityId: booking.id, summary: `Demande ${booking.reference} reçue` });
    after(async () => {
      const b = (await getDictionary("fr")).booking;
      await notifyManagement(
        `Nouvelle demande de booking ${booking.reference}`,
        [
          `Référence : ${booking.reference}`, `Demandeur : ${data.fullName}${data.organization && ` (${data.organization})`}`,
          `E-mail : ${data.email}`, `Téléphone : ${data.phone}`, data.whatsapp ? `WhatsApp : ${data.whatsapp}` : null,
          `Prestation : ${b.services[data.serviceType]}`, `Date souhaitée : ${formatDate(data.eventDate)}`,
          `Lieu : ${[data.venue, data.city, data.country].filter(Boolean).join(", ")}`, `Budget : ${data.budget}`,
          "", data.description, "", `${env.siteUrl}/admin/bookings/${booking.id}`,
        ].filter((l) => l !== null).join("\n"),
        data.email,
      );
      await sendMail({
        to: data.email,
        ...(locale === "fr"
          ? { subject: `Votre demande ${booking.reference}`, text: `Bonjour ${data.fullName},\n\nVotre demande de booking a bien été enregistrée sous la référence ${booking.reference}.\nLe management l’étudie et reviendra vers vous.\n\nCet accusé de réception ne vaut pas confirmation de la prestation.\n\nLe management de Koffi Olomidé` }
          : { subject: `Your request ${booking.reference}`, text: `Hello ${data.fullName},\n\nYour booking request has been saved under reference ${booking.reference}.\nManagement is reviewing it and will get back to you.\n\nThis acknowledgement does not confirm the performance.\n\nKoffi Olomidé’s management` }),
      });
    });
    return { status: "done", reference: booking.reference, email: data.email, mail: mailConfigured };
  } catch (e) {
    return failed(e);
  }
}

export async function submitContact(_: FormState, form: FormData): Promise<FormState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  if (looksAutomated(form)) return { status: "error", message: "rate" };
  try {
    if (!(await allow(`contact:${await clientFingerprint()}`, 5, 3600))) return { status: "error", message: "rate" };
    const { topic, name, organization, email, message } = parsed.data;
    await db.contactMessage.create({ data: { topic, name, organization, email, message } });
    const subject = (await getDictionary("fr")).contact.topics[topic];
    after(() =>
      notifyManagement(`${subject} : ${name}`, `${name}${organization && ` (${organization})`}\n${email}\n\n${message}\n\n${env.siteUrl}/admin/messages`, email),
    );
    return { status: "done", mail: mailConfigured };
  } catch (e) {
    return failed(e);
  }
}

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  const locale = localeOf(form);
  const parsed = newsletterSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  if (looksAutomated(form)) return { status: "error", message: "rate" };
  try {
    if (!(await allow(`newsletter:${await clientFingerprint()}`, 5, 3600))) return { status: "error", message: "rate" };
    const { email } = parsed.data;
    const existing = await db.subscriber.findUnique({ where: { email } });
    // Réponse identique dans tous les cas : le formulaire ne révèle pas qui est abonné.
    if (existing?.status !== "ACTIVE") {
      const data = { locale, status: "PENDING" as const, token: randomBytes(24).toString("base64url"), consentText: (await getDictionary(locale)).newsletter.consent, consentAt: new Date() };
      const subscriber = await db.subscriber.upsert({ where: { email }, create: { email, ...data }, update: { ...data, unsubscribedAt: null } });
      after(() => {
        const link = `${env.siteUrl}${href(locale, "newsletter", "confirm")}?token=${subscriber.token}`;
        return sendMail({
          to: email,
          ...(locale === "fr"
            ? { subject: "Confirmez votre inscription", text: `Bonjour,\n\nConfirmez votre inscription à la newsletter officielle de Koffi Olomidé :\n${link}\n\nSi vous n’êtes pas à l’origine de cette demande, ignorez ce message.` }
            : { subject: "Confirm your subscription", text: `Hello,\n\nConfirm your subscription to Koffi Olomidé’s official newsletter:\n${link}\n\nIf you did not request this, ignore this message.` }),
        });
      });
    }
    return { status: "done", mail: mailConfigured };
  } catch (e) {
    return failed(e);
  }
}

export type TokenState = "idle" | "done" | "invalid";

export async function confirmSubscription(_: TokenState, form: FormData): Promise<TokenState> {
  const { count } = await db.subscriber.updateMany({
    where: { token: String(form.get("token")), status: { in: ["PENDING", "ACTIVE"] } },
    data: { status: "ACTIVE", confirmedAt: new Date() },
  });
  return count ? "done" : "invalid";
}

export async function leaveNewsletter(_: TokenState, form: FormData): Promise<TokenState> {
  const { count } = await db.subscriber.updateMany({
    where: { token: String(form.get("token")) },
    data: { status: "UNSUBSCRIBED", unsubscribedAt: new Date() },
  });
  return count ? "done" : "invalid";
}
